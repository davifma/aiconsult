import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { BriefcaseBusiness, Info, LogOut, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "./components/ui/Badge";
import { Button } from "./components/ui/Button";
import { Card } from "./components/ui/Card";
import { FormField } from "./components/ui/FormField";
import { StatusBanner } from "./components/ui/StatusBanner";
import { supabase } from "./lib/supabase";
import { ClientsSection, type ClientRecord } from "./pages/management/ClientsSection";
import { JourneysSection } from "./pages/management/JourneysSection";
import { PlatformInvitationsSection } from "./pages/consultants/PlatformInvitationsSection";

type PlatformInvitationPreview = {
  valid: boolean;
  status: "pending" | "accepted" | "expired" | "revoked" | "invalid";
  invited_email_hint: string | null;
  expires_at: string | null;
};

type PlatformInvitationAcceptResponse = {
  status: "accepted";
  invitation_id: string;
  is_consultant: boolean;
  can_invite_consultants: boolean;
};

function readInviteTokenFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("invite")?.trim() ?? "";
    return token.length >= 16 ? token : null;
  } catch {
    return null;
  }
}

function clearInviteQueryParam() {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has("invite")) {
      url.searchParams.delete("invite");
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    }
  } catch {
    // Ignora ambiente sem History API completa
  }
}

function formatInviteExpiryPtBr(value: string | null): string {
  if (!value) {
    return "";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(parsed);
}

type ConsultantSession = {
  identity: {
    display_name: string | null;
    email: string;
  };
  is_consultant: boolean;
  can_invite_consultants: boolean;
  setup_available: boolean;
};

type SetupStatus = {
  available: boolean;
};

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");
const SESSION_EXPIRY_SKEW_MS = 30_000;
const TRANSIENT_SESSION_STATUSES = new Set([502, 503, 504]);
const TRANSIENT_RETRY_DELAYS_MS = [250, 500];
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

function isSessionExpiredOrExpiringSoon(targetSession: Session): boolean {
  return (
    typeof targetSession.expires_at === "number" &&
    targetSession.expires_at * 1000 <= Date.now() + SESSION_EXPIRY_SKEW_MS
  );
}

function isDefinitiveRefreshRevocation(refreshError: unknown): boolean {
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

async function fetchSessionWithTransientRetry(accessToken: string): Promise<Response> {
  let attempt = 0;
  while (true) {
    try {
      const response = await fetch(`${apiBaseUrl}/api/session`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (
        !TRANSIENT_SESSION_STATUSES.has(response.status) ||
        attempt >= TRANSIENT_RETRY_DELAYS_MS.length
      ) {
        return response;
      }
    } catch (error) {
      if (attempt >= TRANSIENT_RETRY_DELAYS_MS.length) {
        throw error;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, TRANSIENT_RETRY_DELAYS_MS[attempt]));
    attempt += 1;
  }
}

export default function App() {
  const { t } = useTranslation();
  const [session, setSession] = useState<Session | null>(null);
  const [consultant, setConsultant] = useState<ConsultantSession | null>(null);
  const [authorizedClients, setAuthorizedClients] = useState<ClientRecord[]>([]);
  const [setupAvailable, setSetupAvailable] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [bootstrapCode, setBootstrapCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeState, setNoticeState] = useState<"info" | "success">("info");
  const [sessionRetryTick, setSessionRetryTick] = useState(0);
  const [inviteToken, setInviteToken] = useState<string | null>(() => readInviteTokenFromUrl());
  const [invitePreview, setInvitePreview] = useState<PlatformInvitationPreview | null>(null);
  const [invitePreviewLoading, setInvitePreviewLoading] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteAcceptRetryable, setInviteAcceptRetryable] = useState(false);
  const [inviteAcceptRetryTick, setInviteAcceptRetryTick] = useState(0);
  const [acceptingInvite, setAcceptingInvite] = useState(false);
  const sessionRef = useRef<Session | null>(null);
  const consultantRef = useRef<ConsultantSession | null>(null);
  const validatedAccessTokenRef = useRef<string | null>(null);
  const inviteAcceptCompletedKeyRef = useRef<string | null>(null);
  const inviteAcceptSeqRef = useRef(0);

  sessionRef.current = session;
  consultantRef.current = consultant;

  useEffect(() => {
    let active = true;
    let hydrated = false;
    if (!supabase) {
      setLoading(false);
      setError(t("app.configurationMissing"));
      return;
    }

    void fetch(`${apiBaseUrl}/api/consultant/setup-status`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("setup_status_unavailable");
        }
        return (await response.json()) as SetupStatus;
      })
      .then((result) => {
        if (active) {
          setSetupAvailable(result.available);
          if (!result.available && !readInviteTokenFromUrl()) {
            setMode("signin");
          }
        }
      })
      .catch(() => {
        if (active) {
          setError(t("app.connectionError"));
        }
      });

    void supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!active || hydrated) {
          return;
        }
        hydrated = true;
        if (sessionError) {
          setError(t("app.sessionError"));
          setLoading(false);
          return;
        }
        sessionRef.current = data.session;
        setSession(data.session);
        setLoading(false);
      })
      .catch(() => {
        if (active && !hydrated) {
          hydrated = true;
          setError(t("app.sessionError"));
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) {
        return;
      }
      hydrated = true;
      const previousToken = sessionRef.current?.access_token ?? null;
      const nextToken = nextSession?.access_token ?? null;
      const tokenChanged = previousToken !== nextToken;

      if (tokenChanged) {
        sessionRef.current = nextSession;
        setSession(nextSession);
        if (!nextToken) {
          validatedAccessTokenRef.current = null;
          setConsultant(null);
          setAuthorizedClients([]);
        }
        setError("");
      } else if (event === "SIGNED_OUT" && !nextToken) {
        validatedAccessTokenRef.current = null;
        setConsultant(null);
        setAuthorizedClients([]);
        setError("");
      }

      setLoading(false);
      if (event !== "SIGNED_OUT" && tokenChanged) {
        setNotice("");
        setNoticeState("info");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [t]);

  const sessionAccessToken = session?.access_token ?? null;

  useEffect(() => {
    const currentSession = sessionRef.current;
    if (!sessionAccessToken || !currentSession) {
      validatedAccessTokenRef.current = null;
      setConsultant(null);
      setAuthorizedClients([]);
      return;
    }

    if (
      validatedAccessTokenRef.current === sessionAccessToken &&
      consultantRef.current !== null
    ) {
      return;
    }

    let active = true;
    setError("");

    async function clearStaleLocalSession() {
      if (active) {
        setNotice(t("app.sessionExpiredNotice"));
        setNoticeState("info");
        setError("");
      }
      if (supabase) {
        try {
          await supabase.auth.signOut({ scope: "local" });
        } catch {
          // Ignora falha ao limpar armazenamento local e força retorno ao login
        }
      }
      if (active) {
        validatedAccessTokenRef.current = null;
        sessionRef.current = null;
        setSession(null);
        setConsultant(null);
        setAuthorizedClients([]);
      }
    }

    async function validateSession() {
      try {
        let activeSession: Session = currentSession!;
        let refreshedOnce = false;

        if (isSessionExpiredOrExpiringSoon(activeSession) && supabase) {
          refreshedOnce = true;
          const { data, error: refreshError } = await supabase.auth.refreshSession();
          if (!active) {
            return;
          }
          if (refreshError || !data.session) {
            if (isDefinitiveRefreshRevocation(refreshError)) {
              await clearStaleLocalSession();
              return;
            }
            throw new Error("session_refresh_recoverable");
          }
          activeSession = data.session;
        }

        let response = await fetchSessionWithTransientRetry(activeSession.access_token);
        if (!active) {
          return;
        }

        if (response.status === 401 && supabase && !refreshedOnce) {
          refreshedOnce = true;
          const { data, error: refreshError } = await supabase.auth.refreshSession();
          if (!active) {
            return;
          }
          if (refreshError || !data.session) {
            if (isDefinitiveRefreshRevocation(refreshError)) {
              await clearStaleLocalSession();
              return;
            }
            throw new Error("session_refresh_recoverable");
          }
          if (data.session.access_token === activeSession.access_token) {
            throw new Error("session_refresh_unchanged");
          }
          activeSession = data.session;
          response = await fetchSessionWithTransientRetry(activeSession.access_token);
        }

        if (!active) {
          return;
        }

        if (response.status === 401) {
          await clearStaleLocalSession();
          return;
        }

        if (!response.ok) {
          throw new Error("session_unavailable");
        }

        const result = (await response.json()) as ConsultantSession;
        if (active) {
          validatedAccessTokenRef.current = activeSession.access_token;
          if (activeSession.access_token !== currentSession!.access_token) {
            sessionRef.current = activeSession;
            setSession(activeSession);
          }
          setConsultant(result);
          setSetupAvailable(result.setup_available);
        }
      } catch {
        if (active) {
          setError(t("app.sessionError"));
        }
      }
    }

    void validateSession();

    return () => {
      active = false;
    };
  }, [sessionAccessToken, sessionRetryTick, t]);

  useEffect(() => {
    if (!inviteToken) {
      setInvitePreview(null);
      setInvitePreviewLoading(false);
      setInviteError("");
      return;
    }

    const controller = new AbortController();
    let active = true;
    setInvitePreviewLoading(true);
    setInviteError("");

    async function loadInvitePreview() {
      try {
        const response = await fetch(`${apiBaseUrl}/api/invitations/platform/preview`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: inviteToken }),
          signal: controller.signal,
        });
        if (!active || controller.signal.aborted) {
          return;
        }
        if (!response.ok) {
          throw new Error("invite_preview_failed");
        }
        const preview = (await response.json()) as PlatformInvitationPreview;
        if (!active || controller.signal.aborted) {
          return;
        }
        setInvitePreview(preview);
        if (preview.valid) {
          setMode("signup");
        } else {
          setMode("signin");
          if (preview.status === "expired") {
            setInviteError(t("app.inviteExpiredError"));
          } else if (preview.status === "revoked") {
            setInviteError(t("app.inviteRevokedError"));
          } else if (preview.status === "accepted") {
            setInviteError(t("app.inviteAlreadyAcceptedError"));
          } else {
            setInviteError(t("app.inviteInvalidError"));
          }
        }
      } catch (err) {
        if (
          !active ||
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setInvitePreview(null);
        setInviteError(t("app.invitePreviewError"));
      } finally {
        if (active) {
          setInvitePreviewLoading(false);
        }
      }
    }

    void loadInvitePreview();

    return () => {
      active = false;
      controller.abort();
    };
  }, [inviteToken, t]);

  const hasValidatedSession = consultant !== null;
  const sessionUserKey = session?.user?.id ?? sessionAccessToken;

  useEffect(() => {
    if (!inviteToken || !sessionAccessToken || !invitePreview?.valid || !hasValidatedSession) {
      setAcceptingInvite(false);
      return;
    }
    const attemptKey = `${sessionUserKey}:${inviteToken}:${inviteAcceptRetryTick}`;
    if (inviteAcceptCompletedKeyRef.current === attemptKey) {
      setAcceptingInvite(false);
      return;
    }

    const controller = new AbortController();
    const seq = inviteAcceptSeqRef.current + 1;
    inviteAcceptSeqRef.current = seq;

    let active = true;
    setAcceptingInvite(true);
    setInviteError("");
    setInviteAcceptRetryable(false);

    async function acceptInvitation() {
      try {
        const response = await fetch(`${apiBaseUrl}/api/invitations/platform/accept`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${sessionAccessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token: inviteToken }),
          signal: controller.signal,
        });
        if (!active || controller.signal.aborted || seq !== inviteAcceptSeqRef.current) {
          return;
        }
        if (!response.ok) {
          let detail = "";
          try {
            const body = (await response.json()) as { detail?: unknown };
            detail = typeof body.detail === "string" ? body.detail : "";
          } catch {
            detail = "";
          }
          if (detail === "invitation_recipient_mismatch") {
            inviteAcceptCompletedKeyRef.current = attemptKey;
            setInviteError(t("app.inviteRecipientMismatchError"));
            return;
          }
          if (detail === "already_active_consultant") {
            inviteAcceptCompletedKeyRef.current = attemptKey;
            setInviteError(t("app.inviteAlreadyConsultantError"));
            return;
          }
          if (detail === "invitation_already_accepted") {
            try {
              const reconciled = await fetch(`${apiBaseUrl}/api/session`, {
                headers: { Authorization: `Bearer ${sessionAccessToken}` },
                signal: controller.signal,
              });
              if (!active || controller.signal.aborted || seq !== inviteAcceptSeqRef.current) {
                return;
              }
              if (reconciled.ok) {
                const sessionPayload = (await reconciled.json()) as ConsultantSession;
                if (!active || controller.signal.aborted || seq !== inviteAcceptSeqRef.current) {
                  return;
                }
                if (sessionPayload.is_consultant) {
                  inviteAcceptCompletedKeyRef.current = attemptKey;
                  validatedAccessTokenRef.current = sessionAccessToken;
                  consultantRef.current = sessionPayload;
                  setConsultant(sessionPayload);
                  clearInviteQueryParam();
                  setInviteToken(null);
                  setInvitePreview(null);
                  setInviteError("");
                  setInviteAcceptRetryable(false);
                  setError("");
                  setNoticeState("success");
                  setNotice(t("app.inviteAcceptedNotice"));
                  return;
                }
              }
            } catch {
              if (!active || controller.signal.aborted || seq !== inviteAcceptSeqRef.current) {
                return;
              }
            }
            inviteAcceptCompletedKeyRef.current = attemptKey;
            setInviteError(t("app.inviteAlreadyAcceptedError"));
            return;
          }
          if (detail === "invitation_revoked") {
            inviteAcceptCompletedKeyRef.current = attemptKey;
            setInviteError(t("app.inviteRevokedError"));
            return;
          }
          if (detail === "invitation_expired") {
            inviteAcceptCompletedKeyRef.current = attemptKey;
            setInviteError(t("app.inviteExpiredError"));
            return;
          }
          if (detail === "invitation_invalid") {
            inviteAcceptCompletedKeyRef.current = attemptKey;
            setInviteError(t("app.inviteInvalidError"));
            return;
          }
          inviteAcceptCompletedKeyRef.current = attemptKey;
          setInviteAcceptRetryable(true);
          setInviteError(t("app.inviteAcceptError"));
          return;
        }

        const accepted = (await response.json()) as PlatformInvitationAcceptResponse;
        if (!active || controller.signal.aborted || seq !== inviteAcceptSeqRef.current) {
          return;
        }

        inviteAcceptCompletedKeyRef.current = attemptKey;
        const currentConsultant = consultantRef.current;
        if (currentConsultant) {
          const updatedConsultant: ConsultantSession = {
            ...currentConsultant,
            is_consultant: accepted.is_consultant,
            can_invite_consultants: accepted.can_invite_consultants,
          };
          consultantRef.current = updatedConsultant;
          setConsultant(updatedConsultant);
        }

        clearInviteQueryParam();
        setInviteToken(null);
        setInvitePreview(null);
        setInviteError("");
        setInviteAcceptRetryable(false);
        setError("");
        setNoticeState("success");
        setNotice(t("app.inviteAcceptedNotice"));
        validatedAccessTokenRef.current = null;
        setSessionRetryTick((value) => value + 1);
      } catch (err) {
        if (
          !active ||
          controller.signal.aborted ||
          seq !== inviteAcceptSeqRef.current ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        inviteAcceptCompletedKeyRef.current = attemptKey;
        setInviteAcceptRetryable(true);
        setInviteError(t("app.inviteAcceptError"));
      } finally {
        if (active && seq === inviteAcceptSeqRef.current) {
          setAcceptingInvite(false);
        }
      }
    }

    void acceptInvitation();

    return () => {
      active = false;
      controller.abort();
    };
  }, [hasValidatedSession, inviteAcceptRetryTick, invitePreview?.valid, inviteToken, sessionAccessToken, sessionUserKey, t]);

  async function handleAuthentication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError(t("app.configurationMissing"));
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");
    setNoticeState("info");
    setInviteError("");
    setInviteAcceptRetryable(false);
    try {
      if (mode === "signup" && (setupAvailable || invitePreview?.valid)) {
        const inviteRedirectUrl =
          inviteToken && invitePreview?.valid
            ? new URL(
                `/?invite=${encodeURIComponent(inviteToken)}`,
                window.location.origin,
              ).toString()
            : undefined;
        const { data, error: signupError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name },
            ...(inviteRedirectUrl ? { emailRedirectTo: inviteRedirectUrl } : {}),
          },
        });
        if (signupError) {
          throw signupError;
        }
        if (!data.session) {
          setNotice(t("app.confirmEmail"));
        } else {
          sessionRef.current = data.session;
          setSession(data.session);
          setName("");
          setPassword("");
        }
      } else {
        const { data, error: signinError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signinError) {
          throw signinError;
        }
        sessionRef.current = data.session;
        setSession(data.session);
        setPassword("");
      }
    } catch {
      setError(t("app.authenticationError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInitialSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) {
      setError(t("app.sessionError"));
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}/api/consultant/initial`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ bootstrap_code: bootstrapCode }),
      });
      if (!response.ok) {
        if (response.status === 403) {
          setError(t("app.invalidSetupCode"));
          return;
        }
        if (response.status === 409) {
          setError(t("app.setupAlreadyCompleted"));
          setSetupAvailable(false);
          return;
        }
        throw new Error("initial_setup_failed");
      }

      setBootstrapCode("");
      const refreshed = await fetch(`${apiBaseUrl}/api/session`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!refreshed.ok) {
        throw new Error("session_refresh_failed");
      }
      const updatedSession = (await refreshed.json()) as ConsultantSession;
      setConsultant(updatedSession);
      setSetupAvailable(updatedSession.setup_available);
    } catch {
      setError(t("app.setupError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) {
      return;
    }
    setSubmitting(true);
    try {
      const { error: signoutError } = await supabase.auth.signOut();
      if (signoutError) {
        await supabase.auth.signOut({ scope: "local" });
      }
      validatedAccessTokenRef.current = null;
      inviteAcceptCompletedKeyRef.current = null;
      inviteAcceptSeqRef.current += 1;
      sessionRef.current = null;
      setAcceptingInvite(false);
      setSession(null);
      setConsultant(null);
      setAuthorizedClients([]);
      setError("");
      setNotice("");
      setNoticeState("info");
      setInviteError("");
      setInviteAcceptRetryable(false);
      setPassword("");
    } catch {
      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch {
        // Ignora erro ao limpar sessão local
      }
      validatedAccessTokenRef.current = null;
      inviteAcceptCompletedKeyRef.current = null;
      inviteAcceptSeqRef.current += 1;
      sessionRef.current = null;
      setAcceptingInvite(false);
      setSession(null);
      setConsultant(null);
      setAuthorizedClients([]);
      setError("");
      setNotice("");
      setNoticeState("info");
      setInviteError("");
      setInviteAcceptRetryable(false);
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  const hasValidInvite = Boolean(inviteToken && invitePreview?.valid);
  const canSignup = setupAvailable === true || hasValidInvite;
  const isSignup = mode === "signup" && canSignup;
  const showAuth = !loading && !session;
  const showInitialSetup =
    !loading && session && consultant && !consultant.is_consultant && consultant.setup_available;
  const showSetupClosed =
    !loading && session && consultant && !consultant.is_consultant && !consultant.setup_available;
  const pendingAutoInviteAccept = Boolean(
    hasValidInvite && !inviteError && sessionAccessToken && consultant && !consultant.is_consultant,
  );
  const showConsultancyArea = !loading && Boolean(session) && Boolean(consultant?.is_consultant);

  function handleDismissInvite() {
    clearInviteQueryParam();
    inviteAcceptCompletedKeyRef.current = null;
    inviteAcceptSeqRef.current += 1;
    setAcceptingInvite(false);
    setInviteToken(null);
    setInvitePreview(null);
    setInviteError("");
    setInviteAcceptRetryable(false);
    if (!setupAvailable) {
      setMode("signin");
    }
  }

  function handleRetryInviteAccept() {
    inviteAcceptCompletedKeyRef.current = null;
    setInviteError("");
    setInviteAcceptRetryable(false);
    setInviteAcceptRetryTick((value) => value + 1);
  }

  return (
    <main className="min-h-screen bg-[var(--vsm-surface-canvas)] px-4 py-10 text-[var(--vsm-text-primary)] sm:py-16">
      <div className="mx-auto flex min-h-[70vh] max-w-5xl flex-col">
        <header className="mb-10 flex items-center gap-3.5 sm:mb-12">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--vsm-radius-md)] bg-[var(--vsm-brand-governance)] text-[var(--vsm-text-primary)]">
            <BriefcaseBusiness aria-hidden="true" size={22} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-[0.16em] text-[var(--vsm-brand-primary)]">
              VSM
            </p>
            <h1 className="text-xl font-semibold text-[var(--vsm-text-primary)]">
              {t("app.title")}
            </h1>
          </div>
        </header>

        {showConsultancyArea && session && consultant ? (
          <section className="grid flex-1 items-start gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-10">
            <Card className="border-t-4 border-t-[var(--vsm-brand-governance)]">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-[var(--vsm-radius-md)] bg-[var(--vsm-brand-surface-soft)] text-[var(--vsm-brand-primary)]">
                <ShieldCheck aria-hidden="true" size={23} />
              </div>
              <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vsm-brand-primary)]">
                {t("app.consultancy")}
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-[var(--vsm-text-primary)]">
                {t("app.consultancyArea")}
              </h2>
              <p className="mt-2 [overflow-wrap:anywhere] text-[var(--vsm-text-secondary)]">
                {consultant.identity.display_name || consultant.identity.email}
              </p>
              <Badge
                className="mt-6 w-full"
                data-vsm-badge="permission"
                icon={
                  consultant.can_invite_consultants ? (
                    <ShieldCheck aria-hidden="true" size={18} />
                  ) : (
                    <Info aria-hidden="true" size={18} />
                  )
                }
                tone={consultant.can_invite_consultants ? "governance" : "unavailable"}
              >
                {consultant.can_invite_consultants
                  ? t("app.invitePermission")
                  : t("app.noInvitePermission")}
              </Badge>
              <Button
                className="mt-6"
                disabled={submitting}
                fullWidth
                onClick={handleSignOut}
                variant="secondary"
              >
                <LogOut aria-hidden="true" size={17} />
                {t("app.signOut")}
              </Button>

              {error && (
                <StatusBanner className="mt-5" state="error">
                  {error}
                </StatusBanner>
              )}
              {notice && (
                <StatusBanner className="mt-5" state={noticeState}>
                  {notice}
                </StatusBanner>
              )}
              {inviteError && (
                <div className="mt-5 space-y-2">
                  <StatusBanner state="error">{inviteError}</StatusBanner>
                  <Button onClick={handleDismissInvite} type="button" variant="link">
                    {t("app.inviteDismissAction")}
                  </Button>
                </div>
              )}
            </Card>

            <div className="min-w-0 space-y-6">
              {consultant.can_invite_consultants && (
                <PlatformInvitationsSection
                  accessToken={session.access_token}
                  apiBaseUrl={apiBaseUrl}
                />
              )}
              <ClientsSection
                accessToken={session.access_token}
                apiBaseUrl={apiBaseUrl}
                onClientsChange={setAuthorizedClients}
              />
              <JourneysSection
                accessToken={session.access_token}
                apiBaseUrl={apiBaseUrl}
                clients={authorizedClients}
              />
            </div>
          </section>
        ) : (
          <section className="grid flex-1 items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div className="min-w-0 max-w-xl">
              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-[var(--vsm-brand-primary)]">
                {t("app.eyebrow")}
              </p>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--vsm-text-primary)] sm:text-5xl">
                {t("app.headline")}
              </h2>
              <p className="mt-5 text-base leading-7 text-[var(--vsm-text-secondary)] sm:mt-6 sm:text-lg sm:leading-8">
                {t("app.description")}
              </p>
            </div>

            <Card className="border-t-4 border-t-[var(--vsm-brand-governance)]">
              {loading && <StatusBanner state="info">{t("app.loading")}</StatusBanner>}
              {!loading && session && !consultant && !error && (
                <StatusBanner state="info">{t("app.loading")}</StatusBanner>
              )}

              {showAuth && (
                <>
                  {invitePreviewLoading && (
                    <StatusBanner className="mb-4" state="info">
                      {t("app.inviteValidating")}
                    </StatusBanner>
                  )}
                  {hasValidInvite && invitePreview && (
                    <StatusBanner className="mb-4" state="info">
                      {invitePreview.invited_email_hint
                        ? t("app.inviteValidBanner", {
                            emailHint: invitePreview.invited_email_hint,
                            expiresAt: formatInviteExpiryPtBr(invitePreview.expires_at),
                          })
                        : t("app.inviteValidBannerNoHint", {
                            expiresAt: formatInviteExpiryPtBr(invitePreview.expires_at),
                          })}
                    </StatusBanner>
                  )}
                  {inviteError && (
                    <div className="mb-4 space-y-2">
                      <StatusBanner state="error">{inviteError}</StatusBanner>
                      <Button onClick={handleDismissInvite} type="button" variant="link">
                        {t("app.inviteDismissAction")}
                      </Button>
                    </div>
                  )}
                  <h2 className="text-2xl font-semibold text-[var(--vsm-text-primary)]">
                    {isSignup ? t("app.createAccount") : t("app.signIn")}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--vsm-text-secondary)]">
                    {isSignup
                      ? hasValidInvite && !setupAvailable
                        ? t("app.inviteSignupDescription")
                        : t("app.signupDescription")
                      : t("app.signinDescription")}
                  </p>
                  <form className="mt-6 space-y-4" onSubmit={handleAuthentication}>
                    {isSignup && (
                      <FormField
                        autoComplete="name"
                        label={t("app.name")}
                        onChange={(event) => setName(event.target.value)}
                        required
                        value={name}
                      />
                    )}
                    <FormField
                      autoComplete="email"
                      label={t("app.email")}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      type="email"
                      value={email}
                    />
                    <FormField
                      autoComplete={isSignup ? "new-password" : "current-password"}
                      label={t("app.password")}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      type="password"
                      value={password}
                    />
                    <Button disabled={submitting} fullWidth type="submit" variant="primary">
                      {submitting
                        ? t("app.working")
                        : isSignup
                          ? hasValidInvite
                            ? t("app.inviteSignupSubmit")
                            : t("app.createAccount")
                          : hasValidInvite
                            ? t("app.inviteSigninSubmit")
                            : t("app.signIn")}
                    </Button>
                  </form>
                  {canSignup && (
                    <p className="mt-5 text-center text-sm text-[var(--vsm-text-secondary)]">
                      {isSignup ? t("app.haveAccount") : t("app.needAccount")}{" "}
                      <Button
                        onClick={() => setMode(isSignup ? "signin" : "signup")}
                        variant="link"
                      >
                        {isSignup ? t("app.signIn") : t("app.createAccount")}
                      </Button>
                    </p>
                  )}
                </>
              )}

              {showInitialSetup && (
                <>
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-[var(--vsm-radius-md)] bg-[var(--vsm-brand-surface-soft)] text-[var(--vsm-brand-primary)]">
                    <ShieldCheck aria-hidden="true" size={23} />
                  </div>
                  <h2 className="text-2xl font-semibold text-[var(--vsm-text-primary)]">
                    {t("app.setupTitle")}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--vsm-text-secondary)]">
                    {t("app.setupDescription")}
                  </p>
                  <form className="mt-6 space-y-4" onSubmit={handleInitialSetup}>
                    <FormField
                      autoComplete="off"
                      label={t("app.setupCode")}
                      onChange={(event) => setBootstrapCode(event.target.value)}
                      required
                      type="password"
                      value={bootstrapCode}
                    />
                    <Button disabled={submitting} fullWidth type="submit" variant="primary">
                      {submitting ? t("app.working") : t("app.configureConsultancy")}
                    </Button>
                  </form>
                </>
              )}

              {showSetupClosed && (
                <>
                  {acceptingInvite || pendingAutoInviteAccept ? (
                    <StatusBanner className="mb-4" state="info">
                      {t("app.inviteAccepting")}
                    </StatusBanner>
                  ) : inviteError ? (
                    <div className="space-y-4">
                      <StatusBanner state="error">{inviteError}</StatusBanner>
                      <div className="flex flex-wrap gap-3">
                        {inviteAcceptRetryable && (
                          <Button
                            onClick={handleRetryInviteAccept}
                            type="button"
                            variant="secondary"
                          >
                            {t("app.inviteRetryAccept")}
                          </Button>
                        )}
                        <Button onClick={handleDismissInvite} type="button" variant="link">
                          {t("app.inviteDismissAction")}
                        </Button>
                      </div>
                      <Button
                        disabled={submitting}
                        fullWidth
                        onClick={handleSignOut}
                        variant="primary"
                      >
                        {t("app.signOut")}
                      </Button>
                    </div>
                  ) : (
                    <>
                      <h2 className="text-2xl font-semibold text-[var(--vsm-text-primary)]">
                        {t("app.setupClosedTitle")}
                      </h2>
                      <StatusBanner className="mt-4" state="unavailable">
                        {t("app.setupClosedDescription")}
                      </StatusBanner>
                      <Button
                        className="mt-6"
                        disabled={submitting}
                        fullWidth
                        onClick={handleSignOut}
                        variant="primary"
                      >
                        {t("app.signOut")}
                      </Button>
                    </>
                  )}
                </>
              )}

              {error && (
                <StatusBanner className="mt-5" state="error">
                  {error}
                </StatusBanner>
              )}
              {!loading && session && !consultant && error && (
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button
                    disabled={submitting}
                    onClick={() => {
                      validatedAccessTokenRef.current = null;
                      setSessionRetryTick((value) => value + 1);
                    }}
                    variant="primary"
                  >
                    {t("app.retrySession")}
                  </Button>
                  <Button
                    disabled={submitting}
                    onClick={handleSignOut}
                    variant="secondary"
                  >
                    <LogOut aria-hidden="true" size={17} />
                    {t("app.signOut")}
                  </Button>
                </div>
              )}
              {notice && (
                <StatusBanner className="mt-5" state={noticeState}>
                  {notice}
                </StatusBanner>
              )}
            </Card>
          </section>
        )}

        <footer className="mt-12 border-t border-[var(--vsm-border-default)] pt-5 text-sm text-[var(--vsm-text-secondary)]">
          {t("app.localEnvironment")}
        </footer>
      </div>
    </main>
  );
}
