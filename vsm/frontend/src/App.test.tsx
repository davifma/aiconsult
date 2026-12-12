import { StrictMode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "./i18n";
import App from "./App";

const mockAuth = vi.hoisted(() => ({
  getSession: vi.fn(),
  refreshSession: vi.fn(),
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChange: vi.fn(),
}));

vi.mock("./lib/supabase", () => ({
  supabase: {
    auth: mockAuth,
  },
}));

describe("App", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/");
    mockAuth.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    mockAuth.refreshSession.mockResolvedValue({
      data: { session: null },
      error: new Error("refresh_failed"),
    });
    mockAuth.signUp.mockResolvedValue({
      data: { session: null, user: null },
      error: null,
    });
    mockAuth.signInWithPassword.mockResolvedValue({
      data: { session: null, user: null },
      error: null,
    });
    mockAuth.signOut.mockResolvedValue({ error: null });
    mockAuth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ available: true }),
      }),
    );
  });

  it("apresenta cadastro e acesso em português brasileiro", async () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: /consultoria vsm/i })).toBeInTheDocument();
    expect(await screen.findByLabelText(/nome/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/senha/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /criar conta/i })).toBeInTheDocument();
  });

  it("renova a sessão automaticamente quando /api/session responde 401 com token expirado", async () => {
    mockAuth.getSession.mockResolvedValue({
      data: { session: { access_token: "expired-token" } },
      error: null,
    });
    mockAuth.refreshSession.mockResolvedValue({
      data: { session: { access_token: "refreshed-token" } },
      error: null,
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/session")) {
        const authHeader = (init?.headers as Record<string, string> | undefined)?.Authorization;
        if (authHeader === "Bearer expired-token") {
          return { ok: false, status: 401, json: async () => ({ detail: "invalid_session" }) };
        }
        if (authHeader === "Bearer refreshed-token") {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              identity: {
                display_name: "Consultor Sintético",
                email: "consultor@example.invalid",
              },
              is_consultant: true,
              can_invite_consultants: true,
              setup_available: false,
            }),
          };
        }
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(await screen.findByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    expect(mockAuth.refreshSession).toHaveBeenCalledTimes(1);
  });

  it("oferece recuperação (tentar novamente e encerrar sessão) quando /api/session falha temporariamente", async () => {
    mockAuth.getSession.mockResolvedValue({
      data: { session: { access_token: "active-token" } },
      error: null,
    });

    let sessionAttempts = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/session")) {
        sessionAttempts += 1;
        if (sessionAttempts === 1) {
          return { ok: false, status: 500, json: async () => ({ detail: "proxy_error" }) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            identity: {
              display_name: "Consultor Sintético",
              email: "consultor@example.invalid",
            },
            is_consultant: true,
            can_invite_consultants: true,
            setup_available: false,
          }),
        };
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByText(/não foi possível validar esta sessão/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /encerrar sessão/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /tentar novamente/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    });
  });

  it("renova token antes de /api/session quando a sessão preexistente está expirada e funciona sob StrictMode", async () => {
    const expiredAt = Math.floor(Date.now() / 1000) - 60;
    const freshAt = Math.floor(Date.now() / 1000) + 3600;
    mockAuth.getSession.mockResolvedValue({
      data: { session: { access_token: "stale-stored-token", expires_at: expiredAt } },
      error: null,
    });
    mockAuth.refreshSession.mockResolvedValue({
      data: { session: { access_token: "fresh-restored-token", expires_at: freshAt } },
      error: null,
    });

    const seenSessionTokens: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/session")) {
        const authHeader = (init?.headers as Record<string, string> | undefined)?.Authorization ?? "";
        seenSessionTokens.push(authHeader);
        if (authHeader === "Bearer fresh-restored-token") {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              identity: {
                display_name: "Consultor Sintético",
                email: "consultor@example.invalid",
              },
              is_consultant: true,
              can_invite_consultants: true,
              setup_available: false,
            }),
          };
        }
        return { ok: false, status: 401, json: async () => ({ detail: "invalid_session" }) };
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    expect(await screen.findByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    expect(seenSessionTokens).not.toContain("Bearer stale-stored-token");
    expect(seenSessionTokens).toContain("Bearer fresh-restored-token");
  });

  it("limpa sessão local revogada e volta ao formulário de login quando /api/session retorna 401 e refresh falha", async () => {
    mockAuth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: "revoked-server-token",
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        },
      },
      error: null,
    });
    mockAuth.refreshSession.mockResolvedValue({
      data: { session: null },
      error: { message: "Invalid Refresh Token: Refresh Token Not Found" },
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/session")) {
        return { ok: false, status: 401, json: async () => ({ detail: "invalid_session" }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(await screen.findByRole("button", { name: /^entrar$/i })).toBeInTheDocument();
    expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(screen.getByText(/sessão anterior expirou/i)).toBeInTheDocument();
  });

  it("recupera automaticamente a sessão após indisponibilidade temporária breve do backend (503 -> 200)", async () => {
    mockAuth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: "valid-token",
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        },
      },
      error: null,
    });

    let attempts = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/session")) {
        attempts += 1;
        if (attempts === 1) {
          return { ok: false, status: 503, json: async () => ({ detail: "database_service_unavailable" }) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            identity: {
              display_name: "Consultor Sintético",
              email: "consultor@example.invalid",
            },
            is_consultant: true,
            can_invite_consultants: true,
            setup_available: false,
          }),
        };
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: /área da consultoria/i }, { timeout: 3500 }),
    ).toBeInTheDocument();
    expect(attempts).toBeGreaterThanOrEqual(2);
  });

  it("P2-1: preserva a sessão durante falha transitória (503/rede) na renovação proativa e recupera via Tentar novamente", async () => {
    const expiringSoonAt = Math.floor(Date.now() / 1000) + 10;
    const freshAt = Math.floor(Date.now() / 1000) + 3600;
    mockAuth.getSession.mockResolvedValue({
      data: { session: { access_token: "expiring-token", expires_at: expiringSoonAt } },
      error: null,
    });
    mockAuth.refreshSession
      .mockResolvedValueOnce({
        data: { session: null },
        error: {
          name: "AuthRetryableFetchError",
          status: 503,
          message: "Service temporarily unavailable",
        },
      })
      .mockResolvedValueOnce({
        data: { session: { access_token: "recovered-token", expires_at: freshAt } },
        error: null,
      });

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/session")) {
        const authHeader = (init?.headers as Record<string, string> | undefined)?.Authorization;
        if (authHeader === "Bearer recovered-token") {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              identity: {
                display_name: "Consultor Sintético",
                email: "consultor@example.invalid",
              },
              is_consultant: true,
              can_invite_consultants: true,
              setup_available: false,
            }),
          };
        }
        return { ok: false, status: 401, json: async () => ({ detail: "invalid_session" }) };
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByText(/não foi possível validar esta sessão/i),
    ).toBeInTheDocument();
    expect(mockAuth.signOut).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /tentar novamente/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /encerrar sessão/i })).toBeInTheDocument();
    expect(mockAuth.refreshSession).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /tentar novamente/i }));

    expect(await screen.findByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    expect(mockAuth.refreshSession).toHaveBeenCalledTimes(2);
    expect(mockAuth.signOut).not.toHaveBeenCalled();
  });

  it("P2-1: preserva a sessão quando refreshSession após 401 falha por erro transitório ou desconhecido e recupera ao receber novo token", async () => {
    let authCallback: ((event: string, session: { access_token: string; expires_at?: number } | null) => void) | null =
      null;
    mockAuth.onAuthStateChange.mockImplementation((callback) => {
      authCallback = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
    mockAuth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: "stale-token-401",
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        },
      },
      error: null,
    });
    mockAuth.refreshSession.mockResolvedValueOnce({
      data: { session: null },
      error: { message: "Unexpected upstream gateway timeout" },
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/session")) {
        const authHeader = (init?.headers as Record<string, string> | undefined)?.Authorization;
        if (authHeader === "Bearer auto-refreshed-token") {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              identity: {
                display_name: "Consultor Sintético",
                email: "consultor@example.invalid",
              },
              is_consultant: true,
              can_invite_consultants: true,
              setup_available: false,
            }),
          };
        }
        return { ok: false, status: 401, json: async () => ({ detail: "invalid_session" }) };
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByText(/não foi possível validar esta sessão/i),
    ).toBeInTheDocument();
    expect(mockAuth.signOut).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /tentar novamente/i })).toBeInTheDocument();

    act(() => {
      authCallback?.("TOKEN_REFRESHED", {
        access_token: "auto-refreshed-token",
        expires_at: Math.floor(Date.now() / 1000) + 3600,
      });
    });

    expect(await screen.findByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    expect(mockAuth.signOut).not.toHaveBeenCalled();
  });

  it("P2-1: não trata resposta desconhecida sem sessão (error=null) como revogação definitiva", async () => {
    const expiringSoonAt = Math.floor(Date.now() / 1000) + 5;
    mockAuth.getSession.mockResolvedValue({
      data: { session: { access_token: "unknown-refresh-token", expires_at: expiringSoonAt } },
      error: null,
    });
    mockAuth.refreshSession.mockResolvedValueOnce({
      data: { session: null },
      error: null,
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByText(/não foi possível validar esta sessão/i),
    ).toBeInTheDocument();
    expect(mockAuth.signOut).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /tentar novamente/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /encerrar sessão/i })).toBeInTheDocument();
  });

  it("P2-1: limpa sessão local quando refreshSession proativo indica revogação definitiva por código", async () => {
    const expiringSoonAt = Math.floor(Date.now() / 1000) - 10;
    mockAuth.getSession.mockResolvedValue({
      data: { session: { access_token: "revoked-expiring-token", expires_at: expiringSoonAt } },
      error: null,
    });
    mockAuth.refreshSession.mockResolvedValueOnce({
      data: { session: null },
      error: { code: "refresh_token_already_used", status: 400, message: "Already used" },
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(await screen.findByRole("button", { name: /^entrar$/i })).toBeInTheDocument();
    expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(screen.getByText(/sessão anterior expirou/i)).toBeInTheDocument();
  });

  it("P2-2: preserva erro e controles de recuperação quando onAuthStateChange emite evento com o mesmo token", async () => {
    let authCallback: ((event: string, session: { access_token: string; expires_at?: number } | null) => void) | null =
      null;
    mockAuth.onAuthStateChange.mockImplementation((callback) => {
      authCallback = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });

    const storedSession = {
      access_token: "same-token-under-error",
      expires_at: Math.floor(Date.now() / 1000) + 1800,
    };
    mockAuth.getSession.mockResolvedValue({
      data: { session: storedSession },
      error: null,
    });

    let sessionCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/session")) {
        sessionCalls += 1;
        if (sessionCalls === 1) {
          return { ok: false, status: 500, json: async () => ({ detail: "backend_error" }) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            identity: {
              display_name: "Consultor Sintético",
              email: "consultor@example.invalid",
            },
            is_consultant: true,
            can_invite_consultants: true,
            setup_available: false,
          }),
        };
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByText(/não foi possível validar esta sessão/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar novamente/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /encerrar sessão/i })).toBeInTheDocument();
    expect(sessionCalls).toBe(1);

    // Simula evento posterior do Supabase com o mesmo access_token
    act(() => {
      authCallback?.("SIGNED_IN", { ...storedSession });
    });

    await waitFor(() => {
      expect(screen.getByText(/não foi possível validar esta sessão/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/conectando ao ambiente local/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar novamente/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /encerrar sessão/i })).toBeInTheDocument();
    expect(sessionCalls).toBe(1);

    // Garante que o usuário consegue se recuperar clicando em Tentar novamente
    fireEvent.click(screen.getByRole("button", { name: /tentar novamente/i }));

    expect(await screen.findByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    expect(sessionCalls).toBe(2);
  });

  it("T167 / F04a: não trava em processamento indefinido ao rejeitar aceite de convite com e-mail incorreto (inclusive sob StrictMode)", async () => {
    window.history.replaceState({}, "", "/?invite=synthetic-valid-token-f04-abcdef");
    mockAuth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: "wrong-email-token-f04",
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        },
      },
      error: null,
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/invitations/platform/preview")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            valid: true,
            status: "pending",
            invited_email_hint: "c***@vsm.invalid",
            expires_at: "2026-12-15T22:00:00+00:00",
          }),
        };
      }
      if (url.endsWith("/api/session")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            identity: {
              display_name: "Conta Errada",
              email: "errado@vsm.invalid",
            },
            is_consultant: false,
            can_invite_consultants: false,
            setup_available: false,
          }),
        };
      }
      if (url.endsWith("/api/invitations/platform/accept")) {
        return {
          ok: false,
          status: 403,
          json: async () => ({ detail: "invitation_recipient_mismatch" }),
        };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    expect(
      await screen.findByText(/este convite pertence a outro e-mail/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/concluindo aceite do convite/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/configuração inicial concluída/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /encerrar sessão/i })).toBeInTheDocument();
  });

  it("T167 / F04b: não fica preso indefinidamente em 'Concluindo aceite do convite...' se o efeito for reexecutado enquanto POST /accept está em voo (e-mail incorreto)", async () => {
    window.history.replaceState({}, "", "/?invite=synthetic-valid-token-f04b-abcdef");
    let authCallback:
      | ((event: string, session: { access_token: string; expires_at?: number } | null) => void)
      | null = null;
    mockAuth.onAuthStateChange.mockImplementation((callback) => {
      authCallback = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
    mockAuth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: "wrong-email-token-f04b",
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        },
      },
      error: null,
    });

    let acceptCallCount = 0;
    let resolveFirstAccept!: (value: unknown) => void;
    const firstAcceptPromise = new Promise((resolve) => {
      resolveFirstAccept = resolve;
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/invitations/platform/preview")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            valid: true,
            status: "pending",
            invited_email_hint: "c***@vsm.invalid",
            expires_at: "2026-12-15T22:00:00+00:00",
          }),
        };
      }
      if (url.endsWith("/api/session")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            identity: { display_name: "Conta Errada", email: "errado@vsm.invalid" },
            is_consultant: false,
            can_invite_consultants: false,
            setup_available: false,
          }),
        };
      }
      if (url.endsWith("/api/invitations/platform/accept")) {
        acceptCallCount += 1;
        if (acceptCallCount === 1) {
          return firstAcceptPromise as Promise<Response>;
        }
        return {
          ok: false,
          status: 403,
          json: async () => ({ detail: "invitation_recipient_mismatch" }),
        };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(<App />);

    // Aguarda iniciar o aceite em voo ("Concluindo aceite do convite...")
    expect(await screen.findByText(/concluindo aceite do convite/i)).toBeInTheDocument();

    // Simula atualização de sessão/revalidação (ex.: evento de auth / remount StrictMode) enquanto o 1º POST /accept ainda está em voo
    act(() => {
      authCallback?.("SIGNED_IN", {
        access_token: "wrong-email-token-f04b",
        expires_at: Math.floor(Date.now() / 1000) + 1800,
      });
    });
    rerender(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    // Resolve o 1º POST /accept com 403 invitation_recipient_mismatch
    await act(async () => {
      resolveFirstAccept({
        ok: false,
        status: 403,
        json: async () => ({ detail: "invitation_recipient_mismatch" }),
      });
    });

    // Deve sair de "Concluindo aceite do convite..." e apresentar o erro + Encerrar sessão
    expect(
      await screen.findByText(/este convite pertence a outro e-mail/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/concluindo aceite do convite/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /encerrar sessão/i })).toBeInTheDocument();
  });

  it("T167 / F05a: após aceite correto do convite, não exibe mensagens contraditórias de configuração inicial pendente/fechada", async () => {
    window.history.replaceState({}, "", "/?invite=synthetic-valid-token-f05-abcdef");
    mockAuth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: "right-email-token-f05",
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        },
      },
      error: null,
    });

    let sessionCalls = 0;
    let resolveFollowupSession!: (value: unknown) => void;
    const followupSessionPromise = new Promise((resolve) => {
      resolveFollowupSession = resolve;
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/invitations/platform/preview")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            valid: true,
            status: "pending",
            invited_email_hint: "c***@vsm.invalid",
            expires_at: "2026-12-15T22:00:00+00:00",
          }),
        };
      }
      if (url.endsWith("/api/session")) {
        sessionCalls += 1;
        if (sessionCalls === 1) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              identity: {
                display_name: "Consultor Convidado",
                email: "convidado@vsm.invalid",
              },
              is_consultant: false,
              can_invite_consultants: false,
              setup_available: false,
            }),
          };
        }
        return followupSessionPromise as Promise<Response>;
      }
      if (url.endsWith("/api/invitations/platform/accept")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: "accepted",
            invitation_id: "00000000-0000-4000-8000-00000000f955",
            is_consultant: true,
            can_invite_consultants: false,
          }),
        };
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    // Mesmo antes da conclusão do GET /api/session de revalidação, nunca deve mostrar "Configuração inicial concluída" / "ainda não tem o perfil Consultoria" junto com "Convite aceito com sucesso"
    expect(
      await screen.findByText(/convite aceito com sucesso/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    expect(screen.queryByText(/configuração inicial concluída/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/ainda não tem o perfil consultoria/i),
    ).not.toBeInTheDocument();

    await act(async () => {
      resolveFollowupSession({
        ok: true,
        status: 200,
        json: async () => ({
          identity: {
            display_name: "Consultor Convidado",
            email: "convidado@vsm.invalid",
          },
          is_consultant: true,
          can_invite_consultants: false,
          setup_available: false,
        }),
      });
    });

    expect(screen.getByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    expect(screen.queryByText(/configuração inicial concluída/i)).not.toBeInTheDocument();
  });

  it("T167 / F05b: limpa erro anterior de e-mail incorreto ao encerrar sessão e concluir aceite com a conta correta", async () => {
    window.history.replaceState({}, "", "/?invite=synthetic-valid-token-f05b-abcdef");
    mockAuth.getSession.mockResolvedValue({
      data: {
        session: {
          access_token: "wrong-token-f05b",
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        },
      },
      error: null,
    });
    mockAuth.signInWithPassword.mockResolvedValue({
      data: {
        session: {
          access_token: "correct-token-f05b",
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        },
      },
      error: null,
    });

    let accepted = false;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const authHeader = (init?.headers as Record<string, string> | undefined)?.Authorization ?? "";
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/invitations/platform/preview")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            valid: true,
            status: "pending",
            invited_email_hint: "c***@vsm.invalid",
            expires_at: "2026-12-15T22:00:00+00:00",
          }),
        };
      }
      if (url.endsWith("/api/session")) {
        if (authHeader === "Bearer wrong-token-f05b") {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              identity: { display_name: "Errado", email: "errado@vsm.invalid" },
              is_consultant: false,
              can_invite_consultants: false,
              setup_available: false,
            }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            identity: { display_name: "Correto", email: "correto@vsm.invalid" },
            is_consultant: accepted,
            can_invite_consultants: false,
            setup_available: false,
          }),
        };
      }
      if (url.endsWith("/api/invitations/platform/accept")) {
        if (authHeader === "Bearer wrong-token-f05b") {
          return {
            ok: false,
            status: 403,
            json: async () => ({ detail: "invitation_recipient_mismatch" }),
          };
        }
        accepted = true;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: "accepted",
            invitation_id: "00000000-0000-4000-8000-00000000f956",
            is_consultant: true,
            can_invite_consultants: false,
          }),
        };
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByText(/este convite pertence a outro e-mail/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /encerrar sessão/i }));
    expect(await screen.findByRole("button", { name: /entrar/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^entrar$/i }));
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "correto@vsm.invalid" },
    });
    fireEvent.change(screen.getByLabelText(/senha/i), {
      target: { value: "SenhaSintetica41!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /entrar e aceitar convite/i }));

    expect(await screen.findByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    expect(screen.getByText(/convite aceito com sucesso/i)).toBeInTheDocument();
    expect(screen.queryByText(/este convite pertence a outro e-mail/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/configuração inicial concluída/i)).not.toBeInTheDocument();
  });

  it("Code Review L7: não reenvia POST /api/invitations/platform/accept após renovação de JWT para o mesmo usuário com erro definitivo", async () => {
    window.history.replaceState({}, "", "/?invite=synthetic-token-l7-same-user");
    const initialSession = {
      access_token: "token-l7-v1",
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: "00000000-0000-4000-8000-00000000f977", email: "errado@vsm.invalid" },
    };
    const refreshedSession = {
      access_token: "token-l7-v2",
      expires_at: Math.floor(Date.now() / 1000) + 7200,
      user: { id: "00000000-0000-4000-8000-00000000f977", email: "errado@vsm.invalid" },
    };
    let authCallback: ((event: string, session: unknown) => void) | null = null;
    mockAuth.onAuthStateChange.mockImplementation((cb: (event: string, session: unknown) => void) => {
      authCallback = cb;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
    mockAuth.getSession.mockResolvedValue({ data: { session: initialSession }, error: null });

    let acceptCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/invitations/platform/preview")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            valid: true,
            status: "pending",
            invited_email_hint: "c***@vsm.invalid",
            expires_at: "2026-12-16T22:00:00+00:00",
          }),
        };
      }
      if (url.endsWith("/api/session")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            identity: { display_name: "Errado", email: "errado@vsm.invalid" },
            is_consultant: false,
            can_invite_consultants: false,
            setup_available: false,
          }),
        };
      }
      if (url.endsWith("/api/invitations/platform/accept")) {
        acceptCalls += 1;
        return {
          ok: false,
          status: 403,
          json: async () => ({ detail: "invitation_recipient_mismatch" }),
        };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByText(/este convite pertence a outro e-mail/i),
    ).toBeInTheDocument();
    expect(acceptCalls).toBe(1);

    await act(async () => {
      authCallback?.("TOKEN_REFRESHED", refreshedSession);
    });

    await waitFor(() => {
      expect(screen.getByText(/este convite pertence a outro e-mail/i)).toBeInTheDocument();
    });
    expect(acceptCalls).toBe(1);
  });

  it("Codex P2-1: reconcilia a sessão e abre a Área da Consultoria quando retentativa de /accept retorna 409 invitation_already_accepted mas /api/session confirma is_consultant=true", async () => {
    window.history.replaceState({}, "", "/?invite=synthetic-token-p2-reconcile");
    const activeSession = {
      access_token: "token-p2-reconcile",
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: "00000000-0000-4000-8000-00000000f981", email: "recuperado@vsm.invalid" },
    };
    mockAuth.getSession.mockResolvedValue({ data: { session: activeSession }, error: null });

    let sessionCalls = 0;
    let acceptCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/invitations/platform/preview")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            valid: true,
            status: "pending",
            invited_email_hint: "r***@vsm.invalid",
            expires_at: "2026-12-16T22:00:00+00:00",
          }),
        };
      }
      if (url.endsWith("/api/session")) {
        sessionCalls += 1;
        // 1ª chamada antes do aceite: ainda não é consultor; 2ª chamada após 409: já é consultor!
        return {
          ok: true,
          status: 200,
          json: async () => ({
            identity: { display_name: "Recuperado", email: "recuperado@vsm.invalid" },
            is_consultant: sessionCalls >= 2,
            can_invite_consultants: false,
            setup_available: false,
          }),
        };
      }
      if (url.endsWith("/api/invitations/platform/accept")) {
        acceptCalls += 1;
        if (acceptCalls === 1) {
          // 1ª tentativa comprometeu no banco mas resposta HTTP foi perdida (erro de rede/503)
          return { ok: false, status: 503, json: async () => ({ detail: "database_service_unavailable" }) };
        }
        return {
          ok: false,
          status: 409,
          json: async () => ({ detail: "invitation_already_accepted" }),
        };
      }
      if (url.endsWith("/api/clients") || url.includes("/api/journeys")) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    // 1ª tentativa falha com 503 e oferece botão Tentar novamente
    const retryButton = await screen.findByRole("button", { name: /tentar aceitar novamente/i });
    fireEvent.click(retryButton);

    // 2ª tentativa recebe 409 invitation_already_accepted -> reconcilia via /api/session e abre Área da Consultoria
    expect(await screen.findByRole("heading", { name: /área da consultoria/i })).toBeInTheDocument();
    expect(screen.getByText(/convite aceito com sucesso/i)).toBeInTheDocument();
    expect(screen.queryByText(/este convite já foi utilizado/i)).not.toBeInTheDocument();
    expect(window.location.search).toBe("");
  });

  it("Codex P2-3: preserva o token do convite em emailRedirectTo no signUp quando confirmação por e-mail está ativa", async () => {
    const rawToken = "synthetic-token-p2-email-confirm";
    window.history.replaceState({}, "", `/?invite=${rawToken}`);
    mockAuth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    mockAuth.signUp.mockResolvedValue({
      data: { session: null, user: { id: "00000000-0000-4000-8000-00000000f988" } },
      error: null,
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/consultant/setup-status")) {
        return { ok: true, status: 200, json: async () => ({ available: false }) };
      }
      if (url.endsWith("/api/invitations/platform/preview")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            valid: true,
            status: "pending",
            invited_email_hint: "n***@vsm.invalid",
            expires_at: "2026-12-16T22:00:00+00:00",
          }),
        };
      }
      return { ok: false, status: 500, json: async () => ({ detail: "unexpected" }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByRole("button", { name: /criar conta e aceitar convite/i }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/nome/i), {
      target: { value: "Novo Convidado" },
    });
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: "novo@vsm.invalid" },
    });
    fireEvent.change(screen.getByLabelText(/senha/i), {
      target: { value: "SenhaSintetica41!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /criar conta e aceitar convite/i }));

    await waitFor(() => {
      expect(mockAuth.signUp).toHaveBeenCalledTimes(1);
    });

    const expectedRedirect = `${window.location.origin}/?invite=${encodeURIComponent(rawToken)}`;
    expect(mockAuth.signUp).toHaveBeenCalledWith({
      email: "novo@vsm.invalid",
      password: "SenhaSintetica41!",
      options: {
        data: { display_name: "Novo Convidado" },
        emailRedirectTo: expectedRedirect,
      },
    });
    expect(await screen.findByText(/confirme seu e-mail/i)).toBeInTheDocument();
  });
});
