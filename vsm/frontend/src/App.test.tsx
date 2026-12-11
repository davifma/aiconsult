import { StrictMode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "./i18n";
import App from "./App";

const mockAuth = vi.hoisted(() => ({
  getSession: vi.fn(),
  refreshSession: vi.fn(),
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
    mockAuth.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    mockAuth.refreshSession.mockResolvedValue({
      data: { session: null },
      error: new Error("refresh_failed"),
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
});
