import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "../../../src/i18n";
import {
  PlatformInvitationsSection,
  type PlatformInvitationRecord,
} from "../../../src/pages/consultants/PlatformInvitationsSection";

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

const FUTURE_EXPIRES_AT_1 = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
const FUTURE_EXPIRES_AT_2 = new Date(Date.now() + 72 * 3600 * 1000).toISOString();

const INV_PENDING_1: PlatformInvitationRecord = {
  id: "00000000-0000-4000-8000-00000000f501",
  invited_email: "convidado.um@vsm.invalid",
  status: "pending",
  expires_at: FUTURE_EXPIRES_AT_1,
  created_at: "2026-12-11T22:00:00+00:00",
  accepted_at: null,
  revoked_at: null,
};

const INV_PENDING_2: PlatformInvitationRecord = {
  id: "00000000-0000-4000-8000-00000000f502",
  invited_email: "convidado.dois@vsm.invalid",
  status: "pending",
  expires_at: FUTURE_EXPIRES_AT_2,
  created_at: "2026-12-11T21:00:00+00:00",
  accepted_at: null,
  revoked_at: null,
};

const INV_ACCEPTED: PlatformInvitationRecord = {
  id: "00000000-0000-4000-8000-00000000f503",
  invited_email: "consultor.aceito@vsm.invalid",
  status: "accepted",
  expires_at: "2026-12-14T22:00:00+00:00",
  created_at: "2026-12-10T20:00:00+00:00",
  accepted_at: "2026-12-10T21:00:00+00:00",
  revoked_at: null,
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("PlatformInvitationsSection (Entrega 4.1)", () => {
  it("lista convites, valida e-mail, emite convite com link exibido uma única vez e restaura foco", async () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    const flushFrames = () => {
      for (const cb of rafCallbacks.splice(0, rafCallbacks.length)) {
        cb(performance.now());
      }
    };

    const createdInvitation = {
      id: "00000000-0000-4000-8000-00000000f599",
      invited_email: "novo.consultor@vsm.invalid",
      status: "pending",
      expires_at: FUTURE_EXPIRES_AT_2,
      created_at: "2026-12-11T22:30:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-one-time-token-41-abcdef",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        return Promise.resolve(jsonResponse(createdInvitation, 201));
      }
      return Promise.resolve(jsonResponse({ items: [INV_PENDING_1, INV_ACCEPTED] }));
    });
    vi.stubGlobal("fetch", fetchMock);

    try {
      render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

      expect(await screen.findByText("convidado.um@vsm.invalid")).toBeInTheDocument();
      expect(screen.getByText("consultor.aceito@vsm.invalid")).toBeInTheDocument();

      const newInviteButton = screen.getByRole("button", { name: /convidar consultor/i });
      fireEvent.click(newInviteButton);
      act(flushFrames);

      const emailInput = screen.getByLabelText(/e-mail do consultor convidado/i);
      expect(document.activeElement).toBe(emailInput);

      // Validação acessível de e-mail inválido
      fireEvent.change(emailInput, { target: { value: "invalido" } });
      fireEvent.submit(emailInput.closest("form")!);
      expect(await screen.findByRole("alert")).toHaveTextContent(/e-mail válido/i);

      // Emissão válida
      fireEvent.change(emailInput, { target: { value: "novo.consultor@vsm.invalid" } });
      fireEvent.submit(emailInput.closest("form")!);

      expect(await screen.findByText("novo.consultor@vsm.invalid")).toBeInTheDocument();
      expect(
        screen.getByDisplayValue(/\?invite=synthetic-one-time-token-41-abcdef/),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Este convite é de uso único e não concede acesso automático a clientes/i),
      ).toBeInTheDocument();

      act(flushFrames);
      expect(document.activeElement).toBe(newInviteButton);
    } finally {
      rafSpy.mockRestore();
    }
  });

  it("recupera automaticamente a listagem após erro inicial quando uma emissão funciona e oferece retry manual", async () => {
    const recoveryGetDeferred = createDeferred<ReturnType<typeof jsonResponse>>();
    let getCount = 0;

    const createdInvitation = {
      id: "00000000-0000-4000-8000-00000000f598",
      invited_email: "recuperado@vsm.invalid",
      status: "pending",
      expires_at: FUTURE_EXPIRES_AT_2,
      created_at: "2026-12-11T22:30:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-recovery-token-41-abcdef",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        return Promise.resolve(jsonResponse(createdInvitation, 201));
      }
      getCount += 1;
      if (getCount === 1) {
        return Promise.resolve(jsonResponse({ detail: "temporary_failure" }, 500));
      }
      return recoveryGetDeferred.promise;
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

    expect(
      await screen.findByText(/não foi possível carregar os convites emitidos/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /tentar novamente/i })).toBeInTheDocument();

    // Emite convite enquanto lista está em erro -> dispara GET #2 automaticamente
    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    const emailInput = screen.getByLabelText(/e-mail do consultor convidado/i);
    fireEvent.change(emailInput, { target: { value: "recuperado@vsm.invalid" } });
    fireEvent.submit(emailInput.closest("form")!);

    await waitFor(() => {
      expect(getCount).toBe(2);
    });
    expect(screen.getByText(/carregando convites emitidos/i)).toBeInTheDocument();

    await act(async () => {
      recoveryGetDeferred.resolve(jsonResponse({ items: [createdInvitation] }));
    });

    expect(await screen.findByText("recuperado@vsm.invalid")).toBeInTheDocument();
    expect(
      screen.queryByText(/não foi possível carregar os convites emitidos/i),
    ).not.toBeInTheDocument();
  });

  it("impede revogação duplicada do mesmo convite, permite revogar outro em paralelo, reconcilia conflito 409 e preserva rascunho de criação", async () => {
    const revoke1Deferred = createDeferred<ReturnType<typeof jsonResponse>>();
    const reloadAfterConflictDeferred = createDeferred<ReturnType<typeof jsonResponse>>();

    let revoke1Count = 0;
    let getCount = 0;

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/api/invitations/platform/${INV_PENDING_1.id}/revoke`) && init?.method === "POST") {
        revoke1Count += 1;
        return revoke1Deferred.promise;
      }
      if (url.endsWith(`/api/invitations/platform/${INV_PENDING_2.id}/revoke`) && init?.method === "POST") {
        return Promise.resolve(jsonResponse({ detail: "invitation_already_accepted" }, 409));
      }
      getCount += 1;
      if (getCount === 1) {
        return Promise.resolve(jsonResponse({ items: [INV_PENDING_1, INV_PENDING_2] }));
      }
      return reloadAfterConflictDeferred.promise;
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

    expect(await screen.findByText("convidado.um@vsm.invalid")).toBeInTheDocument();

    // Abre formulário e digita rascunho não enviado (deve permanecer preservado durante revogações)
    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    const draftEmailInput = screen.getByLabelText(/e-mail do consultor convidado/i);
    fireEvent.change(draftEmailInput, { target: { value: "rascunho.preservado@vsm.invalid" } });

    const revokeButtons = screen.getAllByRole("button", { name: /revogar convite/i });
    fireEvent.click(revokeButtons[0]);
    fireEvent.click(revokeButtons[0]);
    expect(revoke1Count).toBe(1);

    // Convite 2 continua revogável em paralelo e retorna 409 (já aceito) -> alerta com e-mail + dispara recarga
    fireEvent.click(revokeButtons[1]);

    expect(
      await screen.findByText(/convidado\.dois@vsm\.invalid.*já foi aceito/i),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(getCount).toBe(2);
    });

    // Conclui revogação 1 e recarga da lista
    await act(async () => {
      revoke1Deferred.resolve(
        jsonResponse({
          ...INV_PENDING_1,
          status: "revoked",
          revoked_at: "2026-12-11T22:40:00+00:00",
        }),
      );
      reloadAfterConflictDeferred.resolve(
        jsonResponse({
          items: [
            { ...INV_PENDING_1, status: "revoked", revoked_at: "2026-12-11T22:40:00+00:00" },
            { ...INV_PENDING_2, status: "accepted", accepted_at: "2026-12-11T22:39:00+00:00" },
          ],
        }),
      );
    });

    expect(await screen.findByText("convidado.um@vsm.invalid")).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail do consultor convidado/i)).toHaveValue(
      "rascunho.preservado@vsm.invalid",
    );
  });

  it("T152 / F02a: remove imediatamente o painel de link individual ao revogar o convite correspondente", async () => {
    const createdInvitation = {
      id: "00000000-0000-4000-8000-00000000f601",
      invited_email: "revogar.link@vsm.invalid",
      status: "pending" as const,
      expires_at: FUTURE_EXPIRES_AT_2,
      created_at: "2026-12-12T10:00:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-f02a-to-revoke",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        return Promise.resolve(jsonResponse(createdInvitation, 201));
      }
      if (
        url.endsWith(`/api/invitations/platform/${createdInvitation.id}/revoke`) &&
        init?.method === "POST"
      ) {
        return Promise.resolve(
          jsonResponse({
            ...createdInvitation,
            status: "revoked",
            revoked_at: "2026-12-12T10:05:00+00:00",
          }),
        );
      }
      return Promise.resolve(jsonResponse({ items: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

    expect(await screen.findByText(/nenhum convite de consultor emitido ainda/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    const emailInput = screen.getByLabelText(/e-mail do consultor convidado/i);
    fireEvent.change(emailInput, { target: { value: createdInvitation.invited_email } });
    fireEvent.submit(emailInput.closest("form")!);

    expect(
      await screen.findByDisplayValue(/\?invite=synthetic-token-f02a-to-revoke/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /copiar link/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /revogar convite/i }));

    expect(await screen.findByText(/convite.*revogado/i)).toBeInTheDocument();
    expect(
      screen.queryByDisplayValue(/\?invite=synthetic-token-f02a-to-revoke/),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /copiar link/i })).not.toBeInTheDocument();
  });

  it("T152 / F02b: revogar outro convite pendente não fecha o painel de link de um convite ainda válido", async () => {
    const createdInvitation = {
      id: "00000000-0000-4000-8000-00000000f602",
      invited_email: "valido.permanece@vsm.invalid",
      status: "pending" as const,
      expires_at: FUTURE_EXPIRES_AT_2,
      created_at: "2026-12-12T10:10:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-f02b-stays-visible",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        return Promise.resolve(jsonResponse(createdInvitation, 201));
      }
      if (
        url.endsWith(`/api/invitations/platform/${INV_PENDING_1.id}/revoke`) &&
        init?.method === "POST"
      ) {
        return Promise.resolve(
          jsonResponse({
            ...INV_PENDING_1,
            status: "revoked",
            revoked_at: "2026-12-12T10:15:00+00:00",
          }),
        );
      }
      return Promise.resolve(jsonResponse({ items: [INV_PENDING_1] }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

    expect(await screen.findByText(INV_PENDING_1.invited_email)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    const emailInput = screen.getByLabelText(/e-mail do consultor convidado/i);
    fireEvent.change(emailInput, { target: { value: createdInvitation.invited_email } });
    fireEvent.submit(emailInput.closest("form")!);

    expect(
      await screen.findByDisplayValue(/\?invite=synthetic-token-f02b-stays-visible/),
    ).toBeInTheDocument();

    // Lista agora possui createdInvitation no topo (índice 0) e INV_PENDING_1 em seguida (índice 1)
    const revokeButtons = screen.getAllByRole("button", { name: /revogar convite/i });
    fireEvent.click(revokeButtons[1]);

    expect(
      await screen.findByText(
        new RegExp(`convite para ${INV_PENDING_1.invited_email} revogado`, "i"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByDisplayValue(/\?invite=synthetic-token-f02b-stays-visible/),
    ).toBeInTheDocument();
  });

  it("T152 / F02c: remove o painel de link em conflito 409 ou recarga com status não pendente, sem que resposta obsoleta feche um link recém-emitido", async () => {
    const staleInitialGet = createDeferred<ReturnType<typeof jsonResponse>>();
    const reloadAfter409 = createDeferred<ReturnType<typeof jsonResponse>>();
    let getCount = 0;

    const createdInvitation = {
      id: "00000000-0000-4000-8000-00000000f603",
      invited_email: "conflito.409@vsm.invalid",
      status: "pending" as const,
      expires_at: FUTURE_EXPIRES_AT_2,
      created_at: "2026-12-12T10:20:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-f02c-conflict",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        return Promise.resolve(jsonResponse(createdInvitation, 201));
      }
      if (
        url.endsWith(`/api/invitations/platform/${createdInvitation.id}/revoke`) &&
        init?.method === "POST"
      ) {
        return Promise.resolve(jsonResponse({ detail: "invitation_already_accepted" }, 409));
      }
      getCount += 1;
      if (getCount === 1) {
        return staleInitialGet.promise;
      }
      if (getCount === 2) {
        return Promise.resolve(jsonResponse({ items: [createdInvitation] }));
      }
      return reloadAfter409.promise;
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

    // Emite convite enquanto GET #1 ainda está em voo (GET #1 não continha o convite novo)
    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    const emailInput = screen.getByLabelText(/e-mail do consultor convidado/i);
    fireEvent.change(emailInput, { target: { value: createdInvitation.invited_email } });
    fireEvent.submit(emailInput.closest("form")!);

    expect(
      await screen.findByDisplayValue(/\?invite=synthetic-token-f02c-conflict/),
    ).toBeInTheDocument();

    // GET #1 obsoleto resolve tarde sem incluir o convite novo -> NÃO deve fechar o link válido
    await act(async () => {
      staleInitialGet.resolve(jsonResponse({ items: [] }));
    });
    expect(
      screen.getByDisplayValue(/\?invite=synthetic-token-f02c-conflict/),
    ).toBeInTheDocument();
    expect(await screen.findByText(createdInvitation.invited_email)).toBeInTheDocument();

    // Tenta revogar e recebe 409 (já aceito) -> link deve desaparecer imediatamente antes mesmo da recarga concluir
    fireEvent.click(screen.getByRole("button", { name: /revogar convite/i }));
    expect(
      await screen.findByText(/conflito\.409@vsm\.invalid.*já foi aceito/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByDisplayValue(/\?invite=synthetic-token-f02c-conflict/),
    ).not.toBeInTheDocument();

    await act(async () => {
      reloadAfter409.resolve(
        jsonResponse({
          items: [
            {
              ...createdInvitation,
              status: "accepted",
              accepted_at: "2026-12-12T10:22:00+00:00",
            },
          ],
        }),
      );
    });
    expect(
      screen.queryByDisplayValue(/\?invite=synthetic-token-f02c-conflict/),
    ).not.toBeInTheDocument();
  });

  it("T152 / F02d: remove imediatamente o painel de link quando o convite expira ou retorna como expirado na recarga", async () => {
    const expiredInvitation = {
      id: "00000000-0000-4000-8000-00000000f604",
      invited_email: "expira.agora@vsm.invalid",
      status: "pending" as const,
      expires_at: "2026-12-12T10:30:00+00:00",
      created_at: "2026-12-12T10:20:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-f02d-expiring",
    };

    const nowSpy = vi
      .spyOn(Date, "now")
      .mockReturnValue(Date.parse("2026-12-12T10:25:00+00:00"));

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        return Promise.resolve(jsonResponse(expiredInvitation, 201));
      }
      return Promise.resolve(
        jsonResponse({
          items: [{ ...expiredInvitation, status: "expired" }],
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    try {
      render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);
      expect(await screen.findByText(expiredInvitation.invited_email)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
      const emailInput = screen.getByLabelText(/e-mail do consultor convidado/i);
      fireEvent.change(emailInput, { target: { value: expiredInvitation.invited_email } });
      fireEvent.submit(emailInput.closest("form")!);

      expect(
        await screen.findByDisplayValue(/\?invite=synthetic-token-f02d-expiring/),
      ).toBeInTheDocument();

      // Avança o relógio além do prazo de validade e tenta copiar o link expirado -> deve descartar o link e recarregar
      nowSpy.mockReturnValue(Date.parse("2026-12-12T10:35:00+00:00"));
      fireEvent.click(screen.getByRole("button", { name: /copiar link/i }));

      await waitFor(() => {
        expect(
          screen.queryByDisplayValue(/\?invite=synthetic-token-f02d-expiring/),
        ).not.toBeInTheDocument();
      });
      expect(screen.queryByText(/link copiado/i)).not.toBeInTheDocument();
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("T152 / F03a: substitui mensagens sequenciais de sucesso sem empilhar avisos desatualizados", async () => {
    const inviteA = {
      id: "00000000-0000-4000-8000-00000000f701",
      invited_email: "sequencial.a@vsm.invalid",
      status: "pending" as const,
      expires_at: FUTURE_EXPIRES_AT_2,
      created_at: "2026-12-12T11:00:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-f03a-1",
    };
    const inviteB = {
      id: "00000000-0000-4000-8000-00000000f702",
      invited_email: "sequencial.b@vsm.invalid",
      status: "pending" as const,
      expires_at: FUTURE_EXPIRES_AT_2,
      created_at: "2026-12-12T11:05:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-f03a-2",
    };
    let postCount = 0;

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        postCount += 1;
        return Promise.resolve(jsonResponse(postCount === 1 ? inviteA : inviteB, 201));
      }
      if (
        url.endsWith(`/api/invitations/platform/${inviteA.id}/revoke`) &&
        init?.method === "POST"
      ) {
        return Promise.resolve(
          jsonResponse({
            ...inviteA,
            status: "revoked",
            revoked_at: "2026-12-12T11:02:00+00:00",
          }),
        );
      }
      return Promise.resolve(jsonResponse({ items: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

    expect(await screen.findByText(/nenhum convite de consultor emitido ainda/i)).toBeInTheDocument();

    // 1. Emite convite A -> exibe apenas sucesso da emissão de A
    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    fireEvent.change(screen.getByLabelText(/e-mail do consultor convidado/i), {
      target: { value: inviteA.invited_email },
    });
    fireEvent.submit(screen.getByLabelText(/e-mail do consultor convidado/i).closest("form")!);

    expect(
      await screen.findByText(/convite individual emitido para sequencial\.a@vsm\.invalid/i),
    ).toBeInTheDocument();

    // 2. Revoga convite A -> sucesso da revogação substitui o sucesso anterior da emissão
    fireEvent.click(screen.getByRole("button", { name: /revogar convite/i }));
    expect(
      await screen.findByText(/convite para sequencial\.a@vsm\.invalid revogado/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/convite individual emitido para sequencial\.a@vsm\.invalid/i),
    ).not.toBeInTheDocument();

    // 3. Emite convite B -> sucesso da emissão de B substitui o sucesso anterior da revogação de A
    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    fireEvent.change(screen.getByLabelText(/e-mail do consultor convidado/i), {
      target: { value: inviteB.invited_email },
    });
    fireEvent.submit(screen.getByLabelText(/e-mail do consultor convidado/i).closest("form")!);

    expect(
      await screen.findByText(/convite individual emitido para sequencial\.b@vsm\.invalid/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/convite para sequencial\.a@vsm\.invalid revogado/i),
    ).not.toBeInTheDocument();
  });

  it("T152 / F03b: preserva alerta de erro ativo de operação independente mesmo após sucesso de outra operação", async () => {
    const inviteC = {
      id: "00000000-0000-4000-8000-00000000f703",
      invited_email: "independente.c@vsm.invalid",
      status: "pending" as const,
      expires_at: FUTURE_EXPIRES_AT_2,
      created_at: "2026-12-12T11:10:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-f03b-1",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (
        url.endsWith(`/api/invitations/platform/${INV_PENDING_1.id}/revoke`) &&
        init?.method === "POST"
      ) {
        return Promise.resolve(jsonResponse({ detail: "temporary_revoke_error" }, 500));
      }
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        return Promise.resolve(jsonResponse(inviteC, 201));
      }
      return Promise.resolve(jsonResponse({ items: [INV_PENDING_1] }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

    expect(await screen.findByText(INV_PENDING_1.invited_email)).toBeInTheDocument();

    // 1. Falha na revogação do convite existente -> gera alerta de erro ativo
    fireEvent.click(screen.getByRole("button", { name: /revogar convite/i }));
    expect(
      await screen.findByText(
        new RegExp(`não foi possível revogar o convite para ${INV_PENDING_1.invited_email}`, "i"),
      ),
    ).toBeInTheDocument();

    // 2. Emite novo convite independente -> sucesso de C aparece SEM ocultar o alerta ativo de erro do convite 1
    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    fireEvent.change(screen.getByLabelText(/e-mail do consultor convidado/i), {
      target: { value: inviteC.invited_email },
    });
    fireEvent.submit(screen.getByLabelText(/e-mail do consultor convidado/i).closest("form")!);

    expect(
      await screen.findByText(/convite individual emitido para independente\.c@vsm\.invalid/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        new RegExp(`não foi possível revogar o convite para ${INV_PENDING_1.invited_email}`, "i"),
      ),
    ).toBeInTheDocument();
  });

  it("T167 / F06a: oculta automaticamente o painel de link e atualiza o status para Expirado quando um convite de 24h expira com a página aberta (tempo controlado)", async () => {
    vi.useFakeTimers();
    const baseTime = new Date("2026-12-12T12:00:00.000Z");
    vi.setSystemTime(baseTime);

    const expiresAtIso = new Date(baseTime.getTime() + 24 * 60 * 60 * 1000).toISOString();
    const createdInvitation = {
      id: "00000000-0000-4000-8000-00000000f801",
      invited_email: "expira.aberto.24h@vsm.invalid",
      status: "pending" as const,
      expires_at: expiresAtIso,
      created_at: baseTime.toISOString(),
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-f06a-open-page-24h",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        return Promise.resolve(jsonResponse(createdInvitation, 201));
      }
      const isNowExpired = Date.now() >= Date.parse(expiresAtIso);
      return Promise.resolve(
        jsonResponse({
          items: isNowExpired ? [{ ...createdInvitation, status: "expired" }] : [],
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText(/nenhum convite de consultor emitido ainda/i)).toBeInTheDocument();

    // Confirma que as opções de validade do usuário permanecem inalteradas (24h, 72h, 168h, 720h)
    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    const expirySelect = screen.getByLabelText(/validade do convite/i) as HTMLSelectElement;
    expect(Array.from(expirySelect.options).map((o) => o.value)).toEqual([
      "24",
      "72",
      "168",
      "720",
    ]);

    fireEvent.change(screen.getByLabelText(/e-mail do consultor convidado/i), {
      target: { value: createdInvitation.invited_email },
    });
    fireEvent.change(expirySelect, { target: { value: "24" } });
    fireEvent.submit(expirySelect.closest("form")!);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByDisplayValue(/\?invite=synthetic-token-f06a-open-page-24h/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /copiar link/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /revogar convite/i })).toBeInTheDocument();

    // 1 segundo antes da expiração (23h59m59s): painel ainda permanece visível
    await act(async () => {
      await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000 - 1_000);
    });
    expect(
      screen.getByDisplayValue(/\?invite=synthetic-token-f06a-open-page-24h/),
    ).toBeInTheDocument();

    // Cruza o instante de expiração (+1s) com a página aberta e sem cliques do usuário
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });

    expect(
      screen.queryByDisplayValue(/\?invite=synthetic-token-f06a-open-page-24h/),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /copiar link/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /revogar convite/i })).not.toBeInTheDocument();
    expect(screen.getByText(/^expirado$/i)).toBeInTheDocument();
  });

  it("T167 / F06b: lida com validade de 720h (30 dias > limite 32-bit de setTimeout) sem ocultar o link prematuramente e ocultando ao expirar", async () => {
    vi.useFakeTimers();
    const baseTime = new Date("2026-12-12T12:00:00.000Z");
    vi.setSystemTime(baseTime);

    const totalMs = 720 * 60 * 60 * 1000;
    const expiresAtIso = new Date(baseTime.getTime() + totalMs).toISOString();
    const createdInvitation = {
      id: "00000000-0000-4000-8000-00000000f802",
      invited_email: "expira.aberto.720h@vsm.invalid",
      status: "pending" as const,
      expires_at: expiresAtIso,
      created_at: baseTime.toISOString(),
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-f06b-open-page-720h",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
        return Promise.resolve(jsonResponse(createdInvitation, 201));
      }
      const isNowExpired = Date.now() >= Date.parse(expiresAtIso);
      return Promise.resolve(
        jsonResponse({
          items: isNowExpired ? [{ ...createdInvitation, status: "expired" }] : [],
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);

    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
    const expirySelect = screen.getByLabelText(/validade do convite/i) as HTMLSelectElement;
    fireEvent.change(screen.getByLabelText(/e-mail do consultor convidado/i), {
      target: { value: createdInvitation.invited_email },
    });
    fireEvent.change(expirySelect, { target: { value: "720" } });
    fireEvent.submit(expirySelect.closest("form")!);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByDisplayValue(/\?invite=synthetic-token-f06b-open-page-720h/),
    ).toBeInTheDocument();

    // Avança 10 dias: não pode ter disparado imediatamente por overflow de timer 32-bit
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10 * 24 * 60 * 60 * 1000);
    });
    expect(
      screen.getByDisplayValue(/\?invite=synthetic-token-f06b-open-page-720h/),
    ).toBeInTheDocument();

    // Avança os 20 dias restantes: expira exatamente ao cruzar expires_at
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20 * 24 * 60 * 60 * 1000);
    });
    expect(
      screen.queryByDisplayValue(/\?invite=synthetic-token-f06b-open-page-720h/),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/^expirado$/i)).toBeInTheDocument();
  });

  it("Code Review L4: não confirma link copiado quando navigator.clipboard não está disponível", async () => {
    const created = {
      id: "00000000-0000-4000-8000-00000000f881",
      invited_email: "sem.clipboard@vsm.invalid",
      status: "pending" as const,
      expires_at: FUTURE_EXPIRES_AT_2,
      created_at: "2026-12-12T11:00:00+00:00",
      accepted_at: null,
      revoked_at: null,
      invitation_token: "synthetic-token-l4-no-clipboard",
    };

    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });

    try {
      const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/api/invitations/platform") && init?.method === "POST") {
          return Promise.resolve(jsonResponse(created, 201));
        }
        return Promise.resolve(jsonResponse({ items: [] }));
      });
      vi.stubGlobal("fetch", fetchMock);

      render(<PlatformInvitationsSection accessToken="synthetic-token" apiBaseUrl="" />);
      expect(await screen.findByText(/nenhum convite de consultor emitido ainda/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /convidar consultor/i }));
      fireEvent.change(screen.getByLabelText(/e-mail do consultor convidado/i), {
        target: { value: created.invited_email },
      });
      fireEvent.submit(screen.getByLabelText(/e-mail do consultor convidado/i).closest("form")!);

      expect(await screen.findByDisplayValue(/\?invite=synthetic-token-l4-no-clipboard/)).toBeInTheDocument();
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /copiar link/i }));
        await Promise.resolve();
      });

      expect(screen.queryByText(/link copiado/i)).not.toBeInTheDocument();
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        value: originalClipboard,
        configurable: true,
      });
    }
  });
});
