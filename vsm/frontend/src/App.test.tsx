import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
      if (url.endsWith("/api/clients")) {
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
      if (url.endsWith("/api/clients")) {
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
});
