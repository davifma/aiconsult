import { supabase } from "./supabase";

const DEFINITIVE_REFRESH_ERROR_NAMES = new Set([
  "AuthSessionMissingError",
  "AuthInvalidJwtError",
]);
const RETRYABLE_OR_AMBIGUOUS_AUTH_ERROR_NAMES = new Set([
  "AuthRetryableFetchError",
  "AuthUnknownError",
  "AuthRefreshDiscardedError",
]);
const DEFINITIVE_REFRESH_ERROR_CODES = new Set([
  "refresh_token_not_found",
  "refresh_token_already_used",
  "session_not_found",
  "session_expired",
  "invalid_grant",
  "bad_jwt",
  "invalid_credentials",
  "user_not_found",
  "user_banned",
  "no_authorization",
]);
const DEFINITIVE_REFRESH_ERROR_PATTERNS = [
  /invalid refresh token/i,
  /refresh token not found/i,
  /refresh token.*(already used|revoked|expired|invalid)/i,
  /invalid_grant/i,
  /auth session missing/i,
  /session[_\s]+(not found|expired)/i,
];

export function isDefinitiveRefreshRevocation(refreshError: unknown): boolean {
  if (!refreshError || typeof refreshError !== "object") {
    return false;
  }

  const candidate = refreshError as {
    name?: unknown;
    code?: unknown;
    status?: unknown;
    message?: unknown;
  };

  if (
    typeof candidate.name === "string" &&
    RETRYABLE_OR_AMBIGUOUS_AUTH_ERROR_NAMES.has(candidate.name)
  ) {
    return false;
  }

  if (
    typeof candidate.status === "number" &&
    (candidate.status === 0 ||
      candidate.status === 408 ||
      candidate.status === 429 ||
      candidate.status >= 500)
  ) {
    return false;
  }

  if (
    typeof candidate.name === "string" &&
    DEFINITIVE_REFRESH_ERROR_NAMES.has(candidate.name)
  ) {
    return true;
  }

  if (
    typeof candidate.code === "string" &&
    DEFINITIVE_REFRESH_ERROR_CODES.has(candidate.code.toLowerCase())
  ) {
    return true;
  }

  if (typeof candidate.message === "string") {
    return DEFINITIVE_REFRESH_ERROR_PATTERNS.some((pattern) =>
      pattern.test(candidate.message as string),
    );
  }

  return false;
}

let sessionExpiredHandler: (() => void) | null = null;

export function registerSessionExpiredHandler(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
}

type SessionClaims = { sub: string; sessionId: string };

type CurrentSession =
  | { status: "absent" }
  | { status: "present"; claims: SessionClaims | null; accessToken: string }
  | { status: "unknown" };

type RefreshOutcome =
  | { kind: "refreshed"; claims: SessionClaims | null; accessToken: string }
  | { kind: "definitive" }
  | { kind: "transient" };

function abortError(): DOMException {
  return new DOMException("Leitura descartada: sessão alterada ou cancelada.", "AbortError");
}

/**
 * Lê o par (sub, session_id) do JWT sem validar assinatura. Serve só para vincular a repetição
 * à sessão original; a autorização continua no backend. Nunca registra o token.
 * Falha fechada: sem os dois claims, retorna null.
 */
function tokenClaims(token: string): SessionClaims | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) {
      return null;
    }
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const parsed = JSON.parse(atob(padded)) as { sub?: unknown; session_id?: unknown };
    if (
      typeof parsed.sub !== "string" ||
      !parsed.sub ||
      typeof parsed.session_id !== "string" ||
      !parsed.session_id
    ) {
      return null;
    }
    return { sub: parsed.sub, sessionId: parsed.session_id };
  } catch {
    return null;
  }
}

function sameSession(a: SessionClaims | null, b: SessionClaims | null): boolean {
  return a !== null && b !== null && a.sub === b.sub && a.sessionId === b.sessionId;
}

async function readCurrentSession(): Promise<CurrentSession> {
  if (!supabase) {
    return { status: "unknown" };
  }
  try {
    const { data } = await supabase.auth.getSession();
    const session = data?.session ?? null;
    if (!session) {
      return { status: "absent" };
    }
    return {
      status: "present",
      claims: tokenClaims(session.access_token),
      accessToken: session.access_token,
    };
  } catch {
    return { status: "unknown" };
  }
}

// Renovação coordenada por sessão original (sub + session_id). A rotação de token na mesma sessão
// compartilha a renovação; sessões distintas, mesmo do mesmo sub, nunca compartilham.
const inFlightRefreshes = new Map<string, Promise<RefreshOutcome>>();

function refreshOnce(claims: SessionClaims): Promise<RefreshOutcome> {
  const key = `${claims.sub}\n${claims.sessionId}`;
  const existing = inFlightRefreshes.get(key);
  if (existing) {
    return existing;
  }
  const attempt: Promise<RefreshOutcome> = (async () => {
    try {
      const { data, error } = await supabase!.auth.refreshSession();
      if (error || !data?.session?.access_token) {
        return isDefinitiveRefreshRevocation(error)
          ? ({ kind: "definitive" } as const)
          : ({ kind: "transient" } as const);
      }
      return {
        kind: "refreshed",
        claims: tokenClaims(data.session.access_token),
        accessToken: data.session.access_token,
      } as const;
    } catch (error) {
      return isDefinitiveRefreshRevocation(error)
        ? ({ kind: "definitive" } as const)
        : ({ kind: "transient" } as const);
    } finally {
      inFlightRefreshes.delete(key);
    }
  })();
  inFlightRefreshes.set(key, attempt);
  return attempt;
}

type FetchWithSessionRecoveryOptions = RequestInit & {
  accessToken: string;
};

/**
 * Leitura autenticada com recuperação limitada após 401.
 * - Só GET/HEAD. Escritas nunca são renovadas nem repetidas.
 * - A repetição só ocorre se a sessão corrente ainda for a original: mesmo par (sub, session_id).
 *   A rotação do token dentro da mesma sessão é permitida. Sem os dois claims, falha fechada.
 * - Se a sessão foi desconectada, substituída (outro sub ou outro session_id) ou a leitura foi
 *   cancelada, a leitura é descartada com AbortError, sem repetir, sem expirar e sem aplicar
 *   resultado.
 */
export async function fetchWithSessionRecovery(
  input: RequestInfo | URL,
  { accessToken, headers, ...init }: FetchWithSessionRecoveryOptions,
): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const buildHeaders = (token: string) => {
    const nextHeaders = new Headers(headers);
    nextHeaders.set("Authorization", `Bearer ${token}`);
    return nextHeaders;
  };

  const response = await fetch(input, {
    ...init,
    headers: buildHeaders(accessToken),
  });

  if (response.status !== 401 || (method !== "GET" && method !== "HEAD")) {
    return response;
  }

  const originalClaims = tokenClaims(accessToken);
  if (!supabase || !originalClaims) {
    return response;
  }

  const signal = init.signal ?? undefined;
  const assertNotAborted = () => {
    if (signal?.aborted) {
      throw abortError();
    }
  };

  const before = await readCurrentSession();
  assertNotAborted();
  if (before.status === "unknown") {
    return response;
  }
  if (before.status === "absent" || !sameSession(before.claims, originalClaims)) {
    throw abortError();
  }

  let replayToken: string;
  if (before.accessToken !== accessToken) {
    // A mesma sessão já foi rotacionada por outra leitura: reutiliza o token vigente.
    replayToken = before.accessToken;
  } else {
    const outcome = await refreshOnce(originalClaims);
    assertNotAborted();

    const after = await readCurrentSession();
    assertNotAborted();
    if (after.status === "present" && !sameSession(after.claims, originalClaims)) {
      throw abortError();
    }

    if (outcome.kind === "transient") {
      return response;
    }
    if (outcome.kind === "definitive") {
      sessionExpiredHandler?.();
      return response;
    }

    if (!sameSession(outcome.claims, originalClaims) || after.status !== "present") {
      throw abortError();
    }
    replayToken = after.accessToken;
  }

  if (replayToken === accessToken) {
    return response;
  }

  const replay = await fetch(input, {
    ...init,
    headers: buildHeaders(replayToken),
  });
  assertNotAborted();

  const final = await readCurrentSession();
  assertNotAborted();
  if (final.status !== "present" || !sameSession(final.claims, originalClaims)) {
    throw abortError();
  }
  return replay;
}
