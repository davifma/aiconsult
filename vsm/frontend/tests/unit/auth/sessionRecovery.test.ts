import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type FakeSession = { access_token: string; user: { id: string } } | null;

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  refreshSession: vi.fn(),
}));

vi.mock("../../../src/lib/supabase", () => ({
  supabase: { auth },
}));

import {
  fetchWithSessionRecovery,
  registerSessionExpiredHandler,
} from "../../../src/lib/sessionRecovery";

function b64url(value: object): string {
  return btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function jwt(sub: string, nonce: string, sessionId: string | null = "session-a"): string {
  const claims: Record<string, string> = { sub, nonce };
  if (sessionId !== null) {
    claims.session_id = sessionId;
  }
  return `${b64url({ alg: "none", typ: "JWT" })}.${b64url(claims)}.sig`;
}

const USER_A = "00000000-0000-4000-8000-0000000000a1";
const USER_B = "00000000-0000-4000-8000-0000000000b2";
const A1 = jwt(USER_A, "1");
const A2 = jwt(USER_A, "2");
const B1 = jwt(USER_B, "1", "session-b");
// Mesmo sub de A, mas outra sessão (session_id distinto)
const AX1 = jwt(USER_A, "x1", "session-a-other");
const A1_NO_SID = jwt(USER_A, "nosid", null);

function sessionOf(token: string, userId: string): FakeSession {
  return { access_token: token, user: { id: userId } };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function authHeader(call: unknown[]): string | null {
  const init = call[1] as { headers: Headers };
  return init.headers.get("Authorization");
}

let current: FakeSession;
let fetchMock: ReturnType<typeof vi.fn>;
let expired: ReturnType<typeof vi.fn>;

beforeEach(() => {
  current = sessionOf(A1, USER_A);
  auth.getSession.mockReset();
  auth.refreshSession.mockReset();
  auth.getSession.mockImplementation(async () => ({ data: { session: current }, error: null }));
  fetchMock = vi.fn(async (_input: unknown, init: { headers: Headers }) => {
    const token = init.headers.get("Authorization")?.replace("Bearer ", "");
    return new Response("{}", { status: token === A1 ? 401 : 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  expired = vi.fn();
  registerSessionExpiredHandler(expired as unknown as () => void);
});

afterEach(() => {
  registerSessionExpiredHandler(null);
  vi.unstubAllGlobals();
});

describe("fetchWithSessionRecovery - vínculo com a identidade original", () => {
  it("não repete a leitura de A com o token de B quando getSession já retorna B", async () => {
    current = sessionOf(B1, USER_B);

    await expect(fetchWithSessionRecovery("/api/journeys", { accessToken: A1 })).rejects.toMatchObject({
      name: "AbortError",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(authHeader(fetchMock.mock.calls[0])).toBe(`Bearer ${A1}`);
    expect(auth.refreshSession).not.toHaveBeenCalled();
    expect(expired).not.toHaveBeenCalled();
  });

  it("não repete a leitura de A com o token de B quando refreshSession retorna B", async () => {
    auth.refreshSession.mockImplementation(async () => {
      current = sessionOf(B1, USER_B);
      return { data: { session: current }, error: null };
    });

    await expect(fetchWithSessionRecovery("/api/journeys", { accessToken: A1 })).rejects.toMatchObject({
      name: "AbortError",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(expired).not.toHaveBeenCalled();
  });

  it("descarta o resultado da repetição se a sessão passar a ser de B durante a leitura", async () => {
    current = sessionOf(A2, USER_A);
    const pending = deferred<Response>();
    fetchMock
      .mockImplementationOnce(async () => new Response("{}", { status: 401 }))
      .mockImplementationOnce(() => pending.promise);

    const result = fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    current = sessionOf(B1, USER_B);
    pending.resolve(new Response("{}", { status: 200 }));

    await expect(result).rejects.toMatchObject({ name: "AbortError" });
    expect(authHeader(fetchMock.mock.calls[1])).toBe(`Bearer ${A2}`);
  });

  it("não expira a sessão de B quando a renovação de A falha de forma definitiva", async () => {
    auth.refreshSession.mockImplementation(async () => {
      current = sessionOf(B1, USER_B);
      return { data: { session: null }, error: { name: "AuthApiError", code: "invalid_grant", status: 400 } };
    });

    await expect(fetchWithSessionRecovery("/api/journeys", { accessToken: A1 })).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(expired).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("não repete nem expira quando a sessão está desconectada", async () => {
    current = null;

    await expect(fetchWithSessionRecovery("/api/journeys", { accessToken: A1 })).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(auth.refreshSession).not.toHaveBeenCalled();
    expect(expired).not.toHaveBeenCalled();
  });

  it("não recupera quando o token original não tem identidade legível", async () => {
    fetchMock.mockImplementationOnce(async () => new Response("{}", { status: 401 }));

    const response = await fetchWithSessionRecovery("/api/journeys", { accessToken: "opaque-token" });

    expect(response.status).toBe(401);
    expect(auth.getSession).not.toHaveBeenCalled();
    expect(auth.refreshSession).not.toHaveBeenCalled();
  });
});

describe("fetchWithSessionRecovery - mesmo sub com session_id distinto", () => {
  it("não repete a leitura da sessão antiga quando getSession já retorna outra sessão do mesmo sub", async () => {
    current = sessionOf(AX1, USER_A);

    await expect(fetchWithSessionRecovery("/api/journeys", { accessToken: A1 })).rejects.toMatchObject({
      name: "AbortError",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(auth.refreshSession).not.toHaveBeenCalled();
    expect(expired).not.toHaveBeenCalled();
  });

  it("não repete a leitura quando refreshSession retorna outra sessão do mesmo sub", async () => {
    auth.refreshSession.mockImplementation(async () => {
      current = sessionOf(AX1, USER_A);
      return { data: { session: current }, error: null };
    });

    await expect(fetchWithSessionRecovery("/api/journeys", { accessToken: A1 })).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(expired).not.toHaveBeenCalled();
  });

  it("descarta a resposta tardia quando a sessão passa a ser outra do mesmo sub durante a repetição", async () => {
    current = sessionOf(A2, USER_A);
    const pending = deferred<Response>();
    fetchMock
      .mockImplementationOnce(async () => new Response("{}", { status: 401 }))
      .mockImplementationOnce(() => pending.promise);

    const result = fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    current = sessionOf(AX1, USER_A);
    pending.resolve(new Response("{}", { status: 200 }));

    await expect(result).rejects.toMatchObject({ name: "AbortError" });
  });

  it("invalid_grant da sessão antiga não expira a sessão nova do mesmo sub", async () => {
    auth.refreshSession.mockImplementation(async () => {
      current = sessionOf(AX1, USER_A);
      return {
        data: { session: null },
        error: { name: "AuthApiError", code: "invalid_grant", status: 400 },
      };
    });

    await expect(fetchWithSessionRecovery("/api/journeys", { accessToken: A1 })).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(expired).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("renovação concorrente que resulta em outra sessão do mesmo sub descarta todas as leituras", async () => {
    const gate = deferred<void>();
    auth.refreshSession.mockImplementation(async () => {
      await gate.promise;
      current = sessionOf(AX1, USER_A);
      return { data: { session: current }, error: null };
    });

    const first = fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });
    const second = fetchWithSessionRecovery("/api/clients", { accessToken: A1 });
    await vi.waitFor(() => expect(auth.refreshSession).toHaveBeenCalledTimes(1));
    gate.resolve();

    await expect(first).rejects.toMatchObject({ name: "AbortError" });
    await expect(second).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("falha fechada quando o token original não tem session_id", async () => {
    fetchMock.mockImplementationOnce(async () => new Response("{}", { status: 401 }));
    current = sessionOf(A1_NO_SID, USER_A);

    const response = await fetchWithSessionRecovery("/api/journeys", { accessToken: A1_NO_SID });

    expect(response.status).toBe(401);
    expect(auth.getSession).not.toHaveBeenCalled();
    expect(auth.refreshSession).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falha fechada quando o token da sessão corrente não tem session_id", async () => {
    current = sessionOf(A1_NO_SID, USER_A);

    await expect(fetchWithSessionRecovery("/api/journeys", { accessToken: A1 })).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(auth.refreshSession).not.toHaveBeenCalled();
    expect(expired).not.toHaveBeenCalled();
  });

  it("permite a rotação do token dentro da mesma sessão (mesmo sub e session_id)", async () => {
    current = sessionOf(A2, USER_A);

    const response = await fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });

    expect(response.status).toBe(200);
    expect(authHeader(fetchMock.mock.calls[1])).toBe(`Bearer ${A2}`);
    expect(auth.refreshSession).not.toHaveBeenCalled();
  });
});

describe("fetchWithSessionRecovery - mesma sessão", () => {
  it("renova uma vez e repete a leitura com o token novo da mesma identidade", async () => {
    auth.refreshSession.mockImplementation(async () => {
      current = sessionOf(A2, USER_A);
      return { data: { session: current }, error: null };
    });

    const response = await fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(authHeader(fetchMock.mock.calls[1])).toBe(`Bearer ${A2}`);
    expect(auth.refreshSession).toHaveBeenCalledTimes(1);
  });

  it("coordena leituras simultâneas da mesma sessão em uma única renovação", async () => {
    const gate = deferred<void>();
    auth.refreshSession.mockImplementation(async () => {
      await gate.promise;
      current = sessionOf(A2, USER_A);
      return { data: { session: current }, error: null };
    });

    const first = fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });
    const second = fetchWithSessionRecovery("/api/clients", { accessToken: A1 });
    await vi.waitFor(() => expect(auth.refreshSession).toHaveBeenCalledTimes(1));
    gate.resolve();

    expect((await first).status).toBe(200);
    expect((await second).status).toBe(200);
    expect(auth.refreshSession).toHaveBeenCalledTimes(1);
  });

  it("com renovação concorrente que passa a ser de B, nenhuma leitura de A é repetida", async () => {
    const gate = deferred<void>();
    auth.refreshSession.mockImplementation(async () => {
      await gate.promise;
      current = sessionOf(B1, USER_B);
      return { data: { session: current }, error: null };
    });

    const first = fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });
    const second = fetchWithSessionRecovery("/api/clients", { accessToken: A1 });
    await vi.waitFor(() => expect(auth.refreshSession).toHaveBeenCalledTimes(1));
    gate.resolve();

    await expect(first).rejects.toMatchObject({ name: "AbortError" });
    await expect(second).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(expired).not.toHaveBeenCalled();
  });

  it("expira a sessão uma vez quando a renovação da própria sessão é revogada", async () => {
    auth.refreshSession.mockImplementation(async () => ({
      data: { session: null },
      error: { name: "AuthApiError", code: "invalid_grant", status: 400 },
    }));

    const response = await fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });

    expect(response.status).toBe(401);
    expect(expired).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("fetchWithSessionRecovery - cancelamento e outros status", () => {
  it("respeita o cancelamento antes de renovar", async () => {
    const controller = new AbortController();
    auth.getSession.mockImplementation(async () => {
      controller.abort();
      return { data: { session: current }, error: null };
    });

    await expect(
      fetchWithSessionRecovery("/api/journeys", { accessToken: A1, signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(auth.refreshSession).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("respeita o cancelamento durante a renovação sem repetir a leitura", async () => {
    const controller = new AbortController();
    auth.refreshSession.mockImplementation(async () => {
      controller.abort();
      current = sessionOf(A2, USER_A);
      return { data: { session: current }, error: null };
    });

    await expect(
      fetchWithSessionRecovery("/api/journeys", { accessToken: A1, signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("não renova nem expira em 403", async () => {
    fetchMock.mockImplementationOnce(async () => new Response("{}", { status: 403 }));

    const response = await fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });

    expect(response.status).toBe(403);
    expect(auth.getSession).not.toHaveBeenCalled();
    expect(auth.refreshSession).not.toHaveBeenCalled();
    expect(expired).not.toHaveBeenCalled();
  });

  it("mantém a sessão e devolve o 401 quando a renovação falha de forma transitória", async () => {
    auth.refreshSession.mockImplementation(async () => ({
      data: { session: null },
      error: { name: "AuthRetryableFetchError", status: 0, message: "Failed to fetch" },
    }));

    const response = await fetchWithSessionRecovery("/api/journeys", { accessToken: A1 });

    expect(response.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(auth.refreshSession).toHaveBeenCalledTimes(1);
    expect(expired).not.toHaveBeenCalled();
  });

  it("nunca renova nem repete escritas", async () => {
    fetchMock.mockImplementationOnce(async () => new Response("{}", { status: 401 }));

    const response = await fetchWithSessionRecovery("/api/journeys/x", {
      accessToken: A1,
      method: "PATCH",
      body: "{}",
    });

    expect(response.status).toBe(401);
    expect(auth.getSession).not.toHaveBeenCalled();
    expect(auth.refreshSession).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
