import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "../../../src/i18n";
import type { ClientRecord } from "../../../src/pages/management/ClientsSection";
import {
  JourneysSection,
  type JourneyRecord,
} from "../../../src/pages/management/JourneysSection";
import {
  initialJourneysState,
  journeysReducer,
} from "../../../src/pages/management/journeysState";

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
};

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const CLIENT_SIBIPIRUNA: ClientRecord = {
  id: "00000000-0000-4000-8000-00000000d101",
  name: "Cliente Sintético Sibipiruna",
  status: "active",
  created_at: "2026-12-10T17:00:00+00:00",
  updated_at: "2026-12-10T17:00:00+00:00",
};

const CLIENT_VAZIO: ClientRecord = {
  id: "00000000-0000-4000-8000-00000000d102",
  name: "Cliente Sintético Sem Jornadas",
  status: "active",
  created_at: "2026-12-10T17:05:00+00:00",
  updated_at: "2026-12-10T17:05:00+00:00",
};

const SIBIPIRUNA_JOURNEYS: JourneyRecord[] = [
  {
    id: "00000000-0000-4000-8000-00000000e101",
    client_id: CLIENT_SIBIPIRUNA.id,
    client_name: CLIENT_SIBIPIRUNA.name,
    name: "Jornada Sibipiruna 1",
    description: "Primeira jornada",
    status: "active",
    created_at: "2026-12-11T15:00:00+00:00",
    updated_at: "2026-12-11T15:00:00+00:00",
  },
  {
    id: "00000000-0000-4000-8000-00000000e102",
    client_id: CLIENT_SIBIPIRUNA.id,
    client_name: CLIENT_SIBIPIRUNA.name,
    name: "Jornada Sibipiruna 2",
    description: "Segunda jornada",
    status: "active",
    created_at: "2026-12-11T15:05:00+00:00",
    updated_at: "2026-12-11T15:05:00+00:00",
  },
];

function jsonResponse(items: JourneyRecord[], status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ items }),
  };
}

describe("JourneysSection - regressão de corrida no filtro por cliente", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ignora resposta atrasada fora de ordem de filtro anterior (cliente sem jornadas não sobrescreve cliente com jornadas)", async () => {
    const initialAll = createDeferred<ReturnType<typeof jsonResponse>>();
    const emptyClientReq = createDeferred<ReturnType<typeof jsonResponse>>();
    const sibipirunaReq = createDeferred<ReturnType<typeof jsonResponse>>();

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes(`client_id=${CLIENT_VAZIO.id}`)) {
        return emptyClientReq.promise;
      }
      if (url.includes(`client_id=${CLIENT_SIBIPIRUNA.id}`)) {
        return sibipirunaReq.promise;
      }
      return initialAll.promise;
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA, CLIENT_VAZIO]}
      />,
    );

    await act(async () => {
      initialAll.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    const filterSelect = screen.getByLabelText(/filtrar por cliente/i);

    // 1. Seleciona cliente sem jornadas (requisição lenta)
    fireEvent.change(filterSelect, { target: { value: CLIENT_VAZIO.id } });
    // 2. Alterna rapidamente para Sibipiruna (requisição mais rápida)
    fireEvent.change(filterSelect, { target: { value: CLIENT_SIBIPIRUNA.id } });

    // 3. Resposta de Sibipiruna chega PRIMEIRO
    await act(async () => {
      sibipirunaReq.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();
    expect(screen.getByText("Jornada Sibipiruna 2")).toBeInTheDocument();

    // 4. Resposta atrasada do cliente sem jornadas chega DEPOIS e NÃO pode sobrescrever a seleção atual
    await act(async () => {
      emptyClientReq.resolve(jsonResponse([]));
    });

    await waitFor(() => {
      expect(screen.getByText("Jornada Sibipiruna 1")).toBeInTheDocument();
      expect(screen.getByText("Jornada Sibipiruna 2")).toBeInTheDocument();
    });
    expect(
      screen.queryByText(/nenhuma jornada encontrada para este cliente/i),
    ).not.toBeInTheDocument();
    expect((filterSelect as HTMLSelectElement).value).toBe(CLIENT_SIBIPIRUNA.id);
  });

  it("não exibe estado vazio incorreto durante o carregamento ao alternar de cliente vazio para cliente com jornadas nem sobrescreve com erro atrasado", async () => {
    const emptyClientReq = createDeferred<ReturnType<typeof jsonResponse>>();
    const slowFailedEmptyReq = createDeferred<ReturnType<typeof jsonResponse>>();
    const sibipirunaReq = createDeferred<ReturnType<typeof jsonResponse>>();

    let emptyCalls = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes(`client_id=${CLIENT_VAZIO.id}`)) {
        emptyCalls += 1;
        return emptyCalls === 1 ? emptyClientReq.promise : slowFailedEmptyReq.promise;
      }
      if (url.includes(`client_id=${CLIENT_SIBIPIRUNA.id}`)) {
        return sibipirunaReq.promise;
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA, CLIENT_VAZIO]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    const filterSelect = screen.getByLabelText(/filtrar por cliente/i);

    // Seleciona cliente vazio e resolve normalmente
    fireEvent.change(filterSelect, { target: { value: CLIENT_VAZIO.id } });
    await act(async () => {
      emptyClientReq.resolve(jsonResponse([]));
    });
    expect(await screen.findByText(/nenhuma jornada encontrada para este cliente/i)).toBeInTheDocument();

    // Re-dispara cliente vazio (falha lenta) e alterna imediatamente para Sibipiruna (pendente)
    fireEvent.change(filterSelect, { target: { value: "" } });
    fireEvent.change(filterSelect, { target: { value: CLIENT_VAZIO.id } });
    fireEvent.change(filterSelect, { target: { value: CLIENT_SIBIPIRUNA.id } });

    // Enquanto Sibipiruna carrega, o erro atrasado da requisição anterior chega
    await act(async () => {
      slowFailedEmptyReq.resolve(jsonResponse([], 500));
    });

    // Durante o carregamento de Sibipiruna, não pode mostrar erro anterior nem "Nenhuma jornada encontrada"
    expect(screen.getByText(/carregando jornadas autorizadas/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/nenhuma jornada encontrada para este cliente/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/não foi possível carregar as jornadas autorizadas/i),
    ).not.toBeInTheDocument();

    // Resposta de Sibipiruna resolve e exibe as duas jornadas
    await act(async () => {
      sibipirunaReq.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();
    expect(screen.getByText("Jornada Sibipiruna 2")).toBeInTheDocument();
  });

  it("P2-1: não insere jornada criada para cliente A na lista do cliente B quando o filtro muda durante o POST", async () => {
    const postDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();
    const emptyClientReq = createDeferred<ReturnType<typeof jsonResponse>>();

    const createdForSibipiruna: JourneyRecord = {
      id: "00000000-0000-4000-8000-00000000e199",
      client_id: CLIENT_SIBIPIRUNA.id,
      client_name: CLIENT_SIBIPIRUNA.name,
      name: "Jornada Criada Em Atraso",
      description: "Pertence apenas a Sibipiruna",
      status: "active",
      created_at: "2026-12-11T16:50:00+00:00",
      updated_at: "2026-12-11T16:50:00+00:00",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/journeys") && init?.method === "POST") {
        return postDeferred.promise;
      }
      if (url.includes(`client_id=${CLIENT_VAZIO.id}`)) {
        return emptyClientReq.promise;
      }
      if (url.includes(`client_id=${CLIENT_SIBIPIRUNA.id}`)) {
        return Promise.resolve(jsonResponse([createdForSibipiruna, ...SIBIPIRUNA_JOURNEYS]));
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA, CLIENT_VAZIO]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Inicia criação de jornada para Cliente A (Sibipiruna) com POST pendente
    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    fireEvent.change(screen.getByLabelText(/cliente da jornada/i), {
      target: { value: CLIENT_SIBIPIRUNA.id },
    });
    fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
      target: { value: "Jornada Criada Em Atraso" },
    });
    fireEvent.click(screen.getByRole("button", { name: /criar jornada/i }));

    // 2. Enquanto o POST está pendente, usuário alterna filtro para Cliente B (sem jornadas)
    const filterSelect = screen.getByLabelText(/filtrar por cliente/i);
    fireEvent.change(filterSelect, { target: { value: CLIENT_VAZIO.id } });

    // 3. Lista do Cliente B carrega vazia
    await act(async () => {
      emptyClientReq.resolve(jsonResponse([]));
    });
    expect(
      await screen.findByText(/nenhuma jornada encontrada para este cliente/i),
    ).toBeInTheDocument();

    // 4. POST do Cliente A termina depois: NÃO pode inserir jornada A na lista do Cliente B
    await act(async () => {
      postDeferred.resolve({
        ok: true,
        status: 201,
        json: async () => createdForSibipiruna,
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/jornada criada com sucesso/i)).toBeInTheDocument();
    });
    expect(screen.queryByText("Jornada Criada Em Atraso")).not.toBeInTheDocument();
    expect(
      screen.getByText(/nenhuma jornada encontrada para este cliente/i),
    ).toBeInTheDocument();
    expect((filterSelect as HTMLSelectElement).value).toBe(CLIENT_VAZIO.id);
  });

  it("P2-1: coordena POST concluído com requisição de listagem em andamento do mesmo filtro sem perder a jornada recém-criada", async () => {
    const postDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();
    const staleListReq = createDeferred<ReturnType<typeof jsonResponse>>();
    const freshListReq = createDeferred<ReturnType<typeof jsonResponse>>();

    const createdForSibipiruna: JourneyRecord = {
      id: "00000000-0000-4000-8000-00000000e198",
      client_id: CLIENT_SIBIPIRUNA.id,
      client_name: CLIENT_SIBIPIRUNA.name,
      name: "Jornada Coordenada",
      description: "",
      status: "active",
      created_at: "2026-12-11T16:51:00+00:00",
      updated_at: "2026-12-11T16:51:00+00:00",
    };

    let sibipirunaListCalls = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/journeys") && init?.method === "POST") {
        return postDeferred.promise;
      }
      if (url.includes(`client_id=${CLIENT_SIBIPIRUNA.id}`)) {
        sibipirunaListCalls += 1;
        return sibipirunaListCalls === 1 ? staleListReq.promise : freshListReq.promise;
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA, CLIENT_VAZIO]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    fireEvent.change(screen.getByLabelText(/cliente da jornada/i), {
      target: { value: CLIENT_SIBIPIRUNA.id },
    });
    fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
      target: { value: "Jornada Coordenada" },
    });
    fireEvent.click(screen.getByRole("button", { name: /criar jornada/i }));

    // Usuário seleciona Sibipiruna enquanto POST está pendente -> listagem 1 fica em andamento
    fireEvent.change(screen.getByLabelText(/filtrar por cliente/i), {
      target: { value: CLIENT_SIBIPIRUNA.id },
    });

    // POST conclui antes da listagem 1
    await act(async () => {
      postDeferred.resolve({
        ok: true,
        status: 201,
        json: async () => createdForSibipiruna,
      });
    });

    // Listagem 1 (antiga, sem a jornada recém-criada) resolve atrasada
    await act(async () => {
      staleListReq.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });

    // Listagem 2 (recarregada após criação) resolve com a jornada criada
    await act(async () => {
      freshListReq.resolve(jsonResponse([createdForSibipiruna, ...SIBIPIRUNA_JOURNEYS]));
    });

    expect(await screen.findByText("Jornada Coordenada")).toBeInTheDocument();
  });

  it("P2-2: conclusão do PATCH da jornada A não substitui o formulário nem descarta alterações não salvas da jornada B", async () => {
    const patchADeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const updatedJourneyA: JourneyRecord = {
      ...SIBIPIRUNA_JOURNEYS[0],
      name: "Jornada Sibipiruna 1 Salva",
      updated_at: "2026-12-11T16:52:00+00:00",
    };
    const updatedJourneyB: JourneyRecord = {
      ...SIBIPIRUNA_JOURNEYS[1],
      name: "Rascunho Preservado Jornada 2",
      updated_at: "2026-12-11T16:53:00+00:00",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`) && init?.method === "PATCH") {
        return patchADeferred.promise;
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`) && init?.method === "PATCH") {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => updatedJourneyB,
        });
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[1],
        });
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Abre edição da Jornada A e inicia PATCH (pendente)
    const inspectButtons = screen.getAllByRole("button", { name: /abrir e editar jornada/i });
    fireEvent.click(inspectButtons[0]);
    const nameInputA = await screen.findByLabelText(/nome da jornada/i);
    expect(nameInputA).toHaveValue("Jornada Sibipiruna 1");

    fireEvent.change(nameInputA, { target: { value: "Jornada Sibipiruna 1 Salva" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar jornada/i }));

    // 2. Enquanto PATCH de A está pendente, abre Jornada B e edita sem salvar
    fireEvent.click(inspectButtons[1]);
    await waitFor(() => {
      expect(screen.getByLabelText(/nome da jornada/i)).toHaveValue("Jornada Sibipiruna 2");
    });
    fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
      target: { value: "Rascunho Preservado Jornada 2" },
    });

    // 3. PATCH de A conclui: lista atualiza A, mas formulário continua em B com o rascunho preservado
    await act(async () => {
      patchADeferred.resolve({
        ok: true,
        status: 200,
        json: async () => updatedJourneyA,
      });
    });

    await waitFor(() => {
      expect(screen.getByText("Jornada Sibipiruna 1 Salva")).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/nome da jornada/i)).toHaveValue("Rascunho Preservado Jornada 2");

    // 4. Usuário consegue salvar B normalmente sem bloqueio
    const saveButtonB = screen.getByRole("button", { name: /salvar jornada/i });
    expect(saveButtonB).not.toBeDisabled();
    fireEvent.click(saveButtonB);
    expect(await screen.findByText("Rascunho Preservado Jornada 2")).toBeInTheDocument();
  });

  it("P2-3: exibe no filtro clientes presentes apenas em jornadas autorizadas sem conceder autorização de criação", async () => {
    const journeyOnlyClientId = "00000000-0000-4000-8000-00000000d999";
    const journeyOnlyClientName = "Cliente Associado Somente à Jornada";
    const journeyOnlyRecord: JourneyRecord = {
      id: "00000000-0000-4000-8000-00000000e999",
      client_id: journeyOnlyClientId,
      client_name: journeyOnlyClientName,
      name: "Jornada Co-Administrada por B",
      description: "Consultor B não está em client_consultant",
      status: "active",
      created_at: "2026-12-11T16:55:00+00:00",
      updated_at: "2026-12-11T16:55:00+00:00",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes(`client_id=${journeyOnlyClientId}`)) {
        return Promise.resolve(jsonResponse([journeyOnlyRecord]));
      }
      if (url.includes(`client_id=${CLIENT_VAZIO.id}`)) {
        return Promise.resolve(jsonResponse([]));
      }
      return Promise.resolve(jsonResponse([journeyOnlyRecord]));
    });
    vi.stubGlobal("fetch", fetchMock);

    // Caso A: consultor B sem nenhum vínculo direto em /api/clients (clients=[])
    const { rerender } = render(
      <JourneysSection accessToken="synthetic-token" apiBaseUrl="" clients={[]} />,
    );

    expect(await screen.findByText("Jornada Co-Administrada por B")).toBeInTheDocument();

    const filterSelectOnly = screen.getByLabelText(/filtrar por cliente/i) as HTMLSelectElement;
    expect(
      Array.from(filterSelectOnly.options).some((opt) => opt.value === journeyOnlyClientId),
    ).toBe(true);
    // Sem clientes próprios em /api/clients, criação continua bloqueada
    expect(screen.getByRole("button", { name: /nova jornada/i })).toBeDisabled();

    fireEvent.change(filterSelectOnly, { target: { value: journeyOnlyClientId } });
    expect(await screen.findByText("Jornada Co-Administrada por B")).toBeInTheDocument();

    // Caso B: consultor B também possui 1 cliente próprio (CLIENT_VAZIO), mas não tem vínculo direto com journeyOnlyClientId
    rerender(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_VAZIO]}
      />,
    );

    const filterSelectMixed = screen.getByLabelText(/filtrar por cliente/i) as HTMLSelectElement;
    const filterOptionValues = Array.from(filterSelectMixed.options).map((opt) => opt.value);
    expect(filterOptionValues).toContain(CLIENT_VAZIO.id);
    expect(filterOptionValues).toContain(journeyOnlyClientId);

    // Ao alternar para CLIENT_VAZIO, o cliente somente-jornada deve permanecer selecionável no filtro
    fireEvent.change(filterSelectMixed, { target: { value: CLIENT_VAZIO.id } });
    expect(
      await screen.findByText(/nenhuma jornada encontrada para este cliente/i),
    ).toBeInTheDocument();
    expect(
      Array.from(filterSelectMixed.options).map((opt) => opt.value),
    ).toContain(journeyOnlyClientId);

    // Ao abrir "Nova jornada", APENAS clientes diretamente autorizados (CLIENT_VAZIO) aparecem na criação
    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    const createClientSelect = screen.getByLabelText(/cliente da jornada/i) as HTMLSelectElement;
    const createOptionValues = Array.from(createClientSelect.options).map((opt) => opt.value);
    expect(createOptionValues).toContain(CLIENT_VAZIO.id);
    expect(createOptionValues).not.toContain(journeyOnlyClientId);
  });

  it("P2-4: libera o carregamento e permite abrir outra jornada após mudança de filtro invalidar uma consulta de detalhes pendente", async () => {
    const staleDetailA = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();
    const freshDetailB = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return staleDetailA.promise;
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`)) {
        return freshDetailB.promise;
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA, CLIENT_VAZIO]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Inicia abertura da Jornada 1 (GET pendente)
    const initialButtons = screen.getAllByRole("button", { name: /abrir e editar jornada/i });
    fireEvent.click(initialButtons[0]);

    // 2. Antes do GET de detalhes da Jornada 1 concluir, altera o filtro de clientes
    const filterSelect = screen.getByLabelText(/filtrar por cliente/i);
    fireEvent.change(filterSelect, { target: { value: CLIENT_SIBIPIRUNA.id } });

    expect(await screen.findByText("Jornada Sibipiruna 2")).toBeInTheDocument();

    // 3. Imediatamente abre a Jornada 2 (NÃO pode estar bloqueada pelo loadingDetailId antigo)
    const filteredButtons = screen.getAllByRole("button", { name: /abrir e editar jornada/i });
    fireEvent.click(filteredButtons[1]);

    await act(async () => {
      freshDetailB.resolve({
        ok: true,
        status: 200,
        json: async () => SIBIPIRUNA_JOURNEYS[1],
      });
    });

    const editNameInput = await screen.findByLabelText(/nome da jornada/i);
    expect(editNameInput).toHaveValue("Jornada Sibipiruna 2");

    // 4. Resposta atrasada do detalhe da Jornada 1 chega depois e NÃO pode sobrescrever a Jornada 2
    await act(async () => {
      staleDetailA.resolve({
        ok: true,
        status: 200,
        json: async () => SIBIPIRUNA_JOURNEYS[0],
      });
    });

    await waitFor(() => {
      expect(screen.getByLabelText(/nome da jornada/i)).toHaveValue("Jornada Sibipiruna 2");
    });
    expect(filteredButtons[0]).not.toHaveAttribute("aria-busy", "true");
  });

  it("P2-5: conclusão de POST anterior não apaga rascunho posterior nem fecha novo formulário, mantendo feedback e evitando duplicação", async () => {
    const firstPostDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const firstCreated: JourneyRecord = {
      id: "00000000-0000-4000-8000-00000000e201",
      client_id: CLIENT_SIBIPIRUNA.id,
      client_name: CLIENT_SIBIPIRUNA.name,
      name: "Jornada Primeiro Envio",
      description: "Primeiro envio",
      status: "active",
      created_at: "2026-12-11T17:30:00+00:00",
      updated_at: "2026-12-11T17:30:00+00:00",
    };

    let postCount = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/journeys") && init?.method === "POST") {
        postCount += 1;
        return firstPostDeferred.promise;
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Abre Nova jornada e envia a primeira criação (POST pendente)
    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
      target: { value: "Jornada Primeiro Envio" },
    });
    const form = screen.getByLabelText(/nome da jornada/i).closest("form")!;
    fireEvent.submit(form);
    // Reenvio acidental imediato na mesma sessão não deve disparar segundo POST
    fireEvent.submit(form);
    expect(postCount).toBe(1);

    // 2. Enquanto o 1º POST está pendente, fecha o formulário pelo cabeçalho, reabre e digita novo rascunho
    const cancelButtons = screen.getAllByRole("button", { name: /^cancelar$/i });
    fireEvent.click(cancelButtons[0]);
    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
      target: { value: "Rascunho Posterior Preservado" },
    });
    fireEvent.change(screen.getByLabelText(/descrição da jornada/i), {
      target: { value: "Descrição do segundo rascunho" },
    });

    // 3. O 1º POST conclui com sucesso: lista atualiza e feedback aparece, mas o novo rascunho e formulário permanecem intactos
    await act(async () => {
      firstPostDeferred.resolve({
        ok: true,
        status: 201,
        json: async () => firstCreated,
      });
    });

    expect(await screen.findByText("Jornada Primeiro Envio")).toBeInTheDocument();
    expect(screen.getByText(/jornada criada com sucesso/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/nome da jornada/i)).toHaveValue("Rascunho Posterior Preservado");
    expect(screen.getByLabelText(/descrição da jornada/i)).toHaveValue(
      "Descrição do segundo rascunho",
    );
    expect(screen.getByRole("button", { name: /criar jornada/i })).not.toBeDisabled();
  });

  it("P2-6 (recuperação): criação bem-sucedida após falha na listagem dispara nova consulta respeitando o filtro ativo, exibe carregamento, limpa o erro e mostra a jornada criada", async () => {
    const recoveryListDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<{ items: JourneyRecord[] }>;
    }>();

    const createdAfterError: JourneyRecord = {
      id: "00000000-0000-4000-8000-00000000e301",
      client_id: CLIENT_SIBIPIRUNA.id,
      client_name: CLIENT_SIBIPIRUNA.name,
      name: "Jornada Recuperada Pós-Erro",
      description: "Criada enquanto a listagem estava em erro",
      status: "active",
      created_at: "2026-12-11T18:10:00+00:00",
      updated_at: "2026-12-11T18:10:00+00:00",
    };

    const listRequestUrls: string[] = [];
    let filteredGetCount = 0;

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/journeys") && init?.method === "POST") {
        return Promise.resolve({
          ok: true,
          status: 201,
          json: async () => createdAfterError,
        });
      }
      if (url.includes(`/api/journeys?client_id=${CLIENT_SIBIPIRUNA.id}`)) {
        listRequestUrls.push(url);
        filteredGetCount += 1;
        if (filteredGetCount === 1) {
          return Promise.resolve({
            ok: false,
            status: 500,
            json: async () => ({ detail: "temporary_list_failure" }),
          });
        }
        return recoveryListDeferred.promise;
      }
      listRequestUrls.push(url);
      return Promise.resolve({
        ok: false,
        status: 500,
        json: async () => ({ detail: "temporary_list_failure" }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA, CLIENT_VAZIO]}
      />,
    );

    // 1. Falha inicial na listagem geral
    expect(
      await screen.findByText(/não foi possível carregar as jornadas autorizadas/i),
    ).toBeInTheDocument();

    // 2. Seleciona filtro específico de cliente, que também falha
    const filterSelect = screen.getByLabelText(/filtrar por cliente/i);
    fireEvent.change(filterSelect, { target: { value: CLIENT_SIBIPIRUNA.id } });
    expect(
      await screen.findByText(/não foi possível carregar as jornadas autorizadas/i),
    ).toBeInTheDocument();
    expect(filteredGetCount).toBe(1);

    // 3. Cria jornada enquanto a listagem filtrada está em erro
    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    fireEvent.change(screen.getByLabelText(/cliente da jornada/i), {
      target: { value: CLIENT_SIBIPIRUNA.id },
    });
    fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
      target: { value: "Jornada Recuperada Pós-Erro" },
    });
    fireEvent.submit(screen.getByLabelText(/nome da jornada/i).closest("form")!);

    // 4. Deve disparar nova consulta respeitando o filtro ativo e exibir carregamento
    await waitFor(() => {
      expect(filteredGetCount).toBe(2);
    });
    expect(listRequestUrls[listRequestUrls.length - 1]).toContain(
      `/api/journeys?client_id=${CLIENT_SIBIPIRUNA.id}`,
    );
    expect(screen.getByText(/carregando jornadas autorizadas/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/não foi possível carregar as jornadas autorizadas/i),
    ).not.toBeInTheDocument();

    // 5. Quando a nova consulta conclui com sucesso, erro some e a jornada criada fica visível
    await act(async () => {
      recoveryListDeferred.resolve(jsonResponse([createdAfterError]));
    });

    expect(await screen.findByText("Jornada Recuperada Pós-Erro")).toBeInTheDocument();
    expect(
      screen.queryByText(/não foi possível carregar as jornadas autorizadas/i),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/carregando jornadas autorizadas/i)).not.toBeInTheDocument();
    expect(screen.getByText(/jornada criada com sucesso/i)).toBeInTheDocument();
  });

  it("P2-6 (nova falha e retry manual): se a nova consulta após criação também falhar, mantém o erro visível e permite tentar novamente manualmente", async () => {
    const secondGetDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<{ detail: string }>;
    }>();
    const manualRetryDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<{ items: JourneyRecord[] }>;
    }>();

    const createdAfterDoubleError: JourneyRecord = {
      id: "00000000-0000-4000-8000-00000000e302",
      client_id: CLIENT_SIBIPIRUNA.id,
      client_name: CLIENT_SIBIPIRUNA.name,
      name: "Jornada Após Dupla Falha",
      description: "Recuperada via retry manual",
      status: "active",
      created_at: "2026-12-11T18:15:00+00:00",
      updated_at: "2026-12-11T18:15:00+00:00",
    };

    let getCount = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/journeys") && init?.method === "POST") {
        return Promise.resolve({
          ok: true,
          status: 201,
          json: async () => createdAfterDoubleError,
        });
      }
      getCount += 1;
      if (getCount === 1) {
        return Promise.resolve({
          ok: false,
          status: 500,
          json: async () => ({ detail: "initial_list_failure" }),
        });
      }
      if (getCount === 2) {
        return secondGetDeferred.promise;
      }
      return manualRetryDeferred.promise;
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    // 1. Falha inicial na listagem
    expect(
      await screen.findByText(/não foi possível carregar as jornadas autorizadas/i),
    ).toBeInTheDocument();

    // 2. Cria jornada com sucesso (dispara 2º GET)
    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
      target: { value: "Jornada Após Dupla Falha" },
    });
    fireEvent.submit(screen.getByLabelText(/nome da jornada/i).closest("form")!);

    await waitFor(() => {
      expect(getCount).toBe(2);
    });
    expect(screen.getByText(/carregando jornadas autorizadas/i)).toBeInTheDocument();

    // 3. O 2º GET também falha: erro permanece visível com ação manual para tentar novamente
    await act(async () => {
      secondGetDeferred.resolve({
        ok: false,
        status: 500,
        json: async () => ({ detail: "second_list_failure" }),
      });
    });

    expect(
      await screen.findByText(/não foi possível carregar as jornadas autorizadas/i),
    ).toBeInTheDocument();
    expect(screen.queryByText("Jornada Após Dupla Falha")).not.toBeInTheDocument();

    const retryButton = screen.getByRole("button", { name: /tentar novamente/i });
    expect(retryButton).toBeInTheDocument();

    // 4. Usuário aciona "Tentar novamente" manualmente e recupera a lista com a jornada criada
    fireEvent.click(retryButton);
    await waitFor(() => {
      expect(getCount).toBe(3);
    });
    expect(screen.getByText(/carregando jornadas autorizadas/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/não foi possível carregar as jornadas autorizadas/i),
    ).not.toBeInTheDocument();

    await act(async () => {
      manualRetryDeferred.resolve(jsonResponse([createdAfterDoubleError]));
    });

    expect(await screen.findByText("Jornada Após Dupla Falha")).toBeInTheDocument();
    expect(
      screen.queryByText(/não foi possível carregar as jornadas autorizadas/i),
    ).not.toBeInTheDocument();
  });

  it("Achado 1a: coordena PATCH concluído com GET de listagem em andamento na troca de filtro para exibir os dados efetivamente persistidos", async () => {
    const patchDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();
    const staleFilteredGet = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<{ items: JourneyRecord[] }>;
    }>();
    const freshFilteredGet = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<{ items: JourneyRecord[] }>;
    }>();

    const updatedJourney1: JourneyRecord = {
      ...SIBIPIRUNA_JOURNEYS[0],
      name: "Jornada Sibipiruna 1 Persistida",
      updated_at: "2026-12-11T19:00:00+00:00",
    };

    let filteredGetCount = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`) && init?.method === "PATCH") {
        return patchDeferred.promise;
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      if (url.includes(`client_id=${CLIENT_SIBIPIRUNA.id}`)) {
        filteredGetCount += 1;
        return filteredGetCount === 1 ? staleFilteredGet.promise : freshFilteredGet.promise;
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA, CLIENT_VAZIO]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Abre Jornada 1, edita e inicia PATCH (pendente)
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const editNameInput = await screen.findByLabelText(/nome da jornada/i);
    fireEvent.change(editNameInput, { target: { value: "Jornada Sibipiruna 1 Persistida" } });
    fireEvent.submit(editNameInput.closest("form")!);

    // 2. Enquanto PATCH está pendente, altera filtro para CLIENT_SIBIPIRUNA (1º GET filtrado inicia antes do PATCH commitar)
    fireEvent.change(screen.getByLabelText(/filtrar por cliente/i), {
      target: { value: CLIENT_SIBIPIRUNA.id },
    });
    await waitFor(() => {
      expect(filteredGetCount).toBe(1);
    });

    // 3. PATCH conclui enquanto o 1º GET filtrado ainda está em andamento: deve disparar 2º GET fresco
    await act(async () => {
      patchDeferred.resolve({
        ok: true,
        status: 200,
        json: async () => updatedJourney1,
      });
    });

    await waitFor(() => {
      expect(filteredGetCount).toBe(2);
    });

    // 4. 1º GET obsoleto chega com o nome antigo (ignorado) e 2º GET fresco traz o dado persistido
    await act(async () => {
      staleFilteredGet.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
      freshFilteredGet.resolve(jsonResponse([updatedJourney1, SIBIPIRUNA_JOURNEYS[1]]));
    });

    expect(await screen.findByText("Jornada Sibipiruna 1 Persistida")).toBeInTheDocument();
  });

  it("Achado 1b: impede duplo envio síncrono e salvamentos simultâneos da mesma jornada entre sessões, preservando edição de outras jornadas", async () => {
    const patchJourney1Deferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const updatedJourney1: JourneyRecord = {
      ...SIBIPIRUNA_JOURNEYS[0],
      name: "Jornada Sibipiruna 1 Salva",
      updated_at: "2026-12-11T19:05:00+00:00",
    };
    const updatedJourney2: JourneyRecord = {
      ...SIBIPIRUNA_JOURNEYS[1],
      name: "Jornada Sibipiruna 2 Salva em Paralelo",
      updated_at: "2026-12-11T19:06:00+00:00",
    };

    let patchCount1 = 0;
    let patchCount2 = 0;

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`) && init?.method === "PATCH") {
        patchCount1 += 1;
        return patchJourney1Deferred.promise;
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`) && init?.method === "PATCH") {
        patchCount2 += 1;
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => updatedJourney2,
        });
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[1],
        });
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Abre Jornada 1 e envia dois submits síncronos seguidos: apenas 1 PATCH deve ser disparado
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const editInput1 = await screen.findByLabelText(/nome da jornada/i);
    fireEvent.change(editInput1, { target: { value: "Jornada Sibipiruna 1 Salva" } });
    const form1 = editInput1.closest("form")!;
    fireEvent.submit(form1);
    fireEvent.submit(form1);
    expect(patchCount1).toBe(1);

    // 2. Enquanto PATCH da Jornada 1 está pendente, fecha e abre a Jornada 2: edição e salvamento de 2 funcionam normalmente
    fireEvent.click(screen.getByRole("button", { name: /fechar jornada/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[1]);
    const editInput2 = await screen.findByLabelText(/nome da jornada/i);
    expect(editInput2).toHaveValue("Jornada Sibipiruna 2");
    expect(screen.getByRole("button", { name: /salvar jornada/i })).not.toBeDisabled();
    fireEvent.change(editInput2, { target: { value: "Jornada Sibipiruna 2 Salva em Paralelo" } });
    fireEvent.submit(editInput2.closest("form")!);

    expect(await screen.findByText("Jornada Sibipiruna 2 Salva em Paralelo")).toBeInTheDocument();
    expect(patchCount2).toBe(1);

    // 3. Reabre a Jornada 1 (nova sessão de edição) enquanto PATCH 1 ainda está pendente:
    //    salvamento da Jornada 1 continua bloqueado até o PATCH anterior concluir
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const reopenedInput1 = await screen.findByLabelText(/nome da jornada/i);
    expect(reopenedInput1).toHaveValue("Jornada Sibipiruna 1");
    expect(screen.getByRole("button", { name: /salvando/i })).toBeDisabled();
    fireEvent.change(reopenedInput1, { target: { value: "Tentativa Concorrente Bloqueada" } });
    fireEvent.submit(reopenedInput1.closest("form")!);
    expect(patchCount1).toBe(1);

    // 4. Quando PATCH 1 conclui, lista reflete dado persistido e novo salvamento volta a ficar disponível
    await act(async () => {
      patchJourney1Deferred.resolve({
        ok: true,
        status: 200,
        json: async () => updatedJourney1,
      });
    });

    expect(await screen.findByText("Jornada Sibipiruna 1 Salva")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /salvar jornada/i })).not.toBeDisabled();
  });

  it("Achado 2: limpa criação já submetida ao abrir uma jornada, mas preserva rascunho ainda não enviado", async () => {
    const postCreateDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const submittedCreated: JourneyRecord = {
      id: "00000000-0000-4000-8000-00000000e401",
      client_id: CLIENT_SIBIPIRUNA.id,
      client_name: CLIENT_SIBIPIRUNA.name,
      name: "Jornada Já Submetida",
      description: "Escopo já submetido",
      status: "active",
      created_at: "2026-12-11T19:10:00+00:00",
      updated_at: "2026-12-11T19:10:00+00:00",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/journeys") && init?.method === "POST") {
        return postCreateDeferred.promise;
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      if (url.endsWith(`/api/journeys/${submittedCreated.id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => submittedCreated,
        });
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // Parte A: dados já submetidos não devem reaparecer ao reabrir "Nova jornada"
    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
      target: { value: "Jornada Já Submetida" },
    });
    fireEvent.change(screen.getByLabelText(/descrição da jornada/i), {
      target: { value: "Escopo já submetido" },
    });
    fireEvent.submit(screen.getByLabelText(/nome da jornada/i).closest("form")!);

    // Abre uma jornada existente enquanto o POST está pendente
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    expect(await screen.findByRole("heading", { name: /consulta e edição da jornada/i })).toBeInTheDocument();

    await act(async () => {
      postCreateDeferred.resolve({
        ok: true,
        status: 201,
        json: async () => submittedCreated,
      });
    });

    expect(await screen.findByText("Jornada Já Submetida")).toBeInTheDocument();

    // Ao abrir "Nova jornada" novamente, os campos devem estar limpos
    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    expect(screen.getByLabelText(/nome da jornada/i)).toHaveValue("");
    expect(screen.getByLabelText(/descrição da jornada/i)).toHaveValue("");

    // Parte B: rascunho ainda não enviado NÃO deve ser descartado silenciosamente ao consultar uma jornada
    fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
      target: { value: "Rascunho Ainda Não Enviado" },
    });
    fireEvent.change(screen.getByLabelText(/descrição da jornada/i), {
      target: { value: "Anotação local preservada" },
    });

    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    expect(await screen.findByRole("heading", { name: /consulta e edição da jornada/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /nova jornada/i }));
    expect(screen.getByLabelText(/nome da jornada/i)).toHaveValue("Rascunho Ainda Não Enviado");
    expect(screen.getByLabelText(/descrição da jornada/i)).toHaveValue("Anotação local preservada");
  });

  it("Achado 3: associa mensagens de sucesso e erro à jornada afetada sem ocultar falha em segundo plano nem confundir com a jornada aberta", async () => {
    const patchJourney1Deferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<{ detail: string }>;
    }>();

    const updatedJourney2: JourneyRecord = {
      ...SIBIPIRUNA_JOURNEYS[1],
      name: "Jornada Sibipiruna 2 Atualizada",
      updated_at: "2026-12-11T19:15:00+00:00",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`) && init?.method === "PATCH") {
        return patchJourney1Deferred.promise;
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`) && init?.method === "PATCH") {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => updatedJourney2,
        });
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[1],
        });
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Inicia salvamento da Jornada 1 (falhará em segundo plano)
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const editInput1 = await screen.findByLabelText(/nome da jornada/i);
    fireEvent.change(editInput1, { target: { value: "Jornada Sibipiruna 1 Com Erro" } });
    fireEvent.submit(editInput1.closest("form")!);

    // 2. Abre e salva a Jornada 2 com sucesso
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[1]);
    const editInput2 = await screen.findByLabelText(/nome da jornada/i);
    fireEvent.change(editInput2, { target: { value: "Jornada Sibipiruna 2 Atualizada" } });
    fireEvent.submit(editInput2.closest("form")!);

    expect(
      await screen.findByText(/jornada atualizada com sucesso.*jornada sibipiruna 2 atualizada/i),
    ).toBeInTheDocument();

    // 3. PATCH 1 falha em segundo plano: erro deve citar explicitamente Jornada Sibipiruna 1 e NÃO apagar o sucesso da Jornada 2
    await act(async () => {
      patchJourney1Deferred.resolve({
        ok: false,
        status: 500,
        json: async () => ({ detail: "update_failed" }),
      });
    });

    expect(
      await screen.findByText(/não foi possível atualizar os dados da jornada.*jornada sibipiruna 1/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/jornada atualizada com sucesso.*jornada sibipiruna 2 atualizada/i),
    ).toBeInTheDocument();
  });

  it("Achado 4: restaura foco após criação, foca ao reabrir a mesma jornada, preserva origem em falha de abertura e não rouba foco de formulário mais recente", async () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });

    function flushAnimationFrames() {
      const pending = rafCallbacks.splice(0, rafCallbacks.length);
      for (const callback of pending) {
        callback(performance.now());
      }
    }

    const slowCreateDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const createdFast: JourneyRecord = {
      id: "00000000-0000-4000-8000-00000000e501",
      client_id: CLIENT_SIBIPIRUNA.id,
      client_name: CLIENT_SIBIPIRUNA.name,
      name: "Jornada Foco Criação",
      description: "",
      status: "active",
      created_at: "2026-12-11T19:20:00+00:00",
      updated_at: "2026-12-11T19:20:00+00:00",
    };
    const createdSlow: JourneyRecord = {
      id: "00000000-0000-4000-8000-00000000e502",
      client_id: CLIENT_SIBIPIRUNA.id,
      client_name: CLIENT_SIBIPIRUNA.name,
      name: "Jornada Lenta Anterior",
      description: "",
      status: "active",
      created_at: "2026-12-11T19:21:00+00:00",
      updated_at: "2026-12-11T19:21:00+00:00",
    };

    let postCalls = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/journeys") && init?.method === "POST") {
        postCalls += 1;
        if (postCalls === 1) {
          return Promise.resolve({
            ok: true,
            status: 201,
            json: async () => createdFast,
          });
        }
        return slowCreateDeferred.promise;
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`)) {
        return Promise.resolve({
          ok: false,
          status: 500,
          json: async () => ({ detail: "detail_failed" }),
        });
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    try {
      render(
        <JourneysSection
          accessToken="synthetic-token"
          apiBaseUrl=""
          clients={[CLIENT_SIBIPIRUNA]}
        />,
      );

      expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

      // 4a. Criação bem-sucedida devolve o foco para o botão "Nova jornada"
      const newJourneyButton = screen.getByRole("button", { name: /nova jornada/i });
      fireEvent.click(newJourneyButton);
      act(() => {
        flushAnimationFrames();
      });
      const createInput = screen.getByLabelText(/nome da jornada/i);
      fireEvent.change(createInput, { target: { value: "Jornada Foco Criação" } });
      fireEvent.submit(createInput.closest("form")!);

      expect(await screen.findByText("Jornada Foco Criação")).toBeInTheDocument();
      act(() => {
        flushAnimationFrames();
      });
      expect(document.activeElement).toBe(newJourneyButton);

      // 4b. Reabrir a MESMA jornada já selecionada move o foco de volta para "Nome da jornada"
      const inspectButtons = screen.getAllByRole("button", { name: /abrir e editar jornada/i });
      const journey1Button = inspectButtons[1]; // index 0 é createdFast recém-inserida no topo
      const journey2Button = inspectButtons[2];

      fireEvent.click(journey1Button);
      const editInput = await screen.findByLabelText(/nome da jornada/i);
      act(() => {
        flushAnimationFrames();
      });
      expect(document.activeElement).toBe(editInput);

      // Move foco para fora (botão da própria jornada 1 na lista) e aciona novamente
      journey1Button.focus();
      expect(document.activeElement).toBe(journey1Button);
      fireEvent.click(journey1Button);
      await waitFor(() => {
        flushAnimationFrames();
        expect(document.activeElement).toBe(screen.getByLabelText(/nome da jornada/i));
      });

      // 4c. Falha ao tentar abrir Jornada 2 NÃO deve corromper a origem do foco da Jornada 1 aberta
      fireEvent.click(journey2Button);
      expect(
        await screen.findByText(/não foi possível consultar esta jornada/i),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: /fechar jornada/i }));
      act(() => {
        flushAnimationFrames();
      });
      expect(document.activeElement).toBe(journey1Button);

      // 4d. Conclusão de POST anterior NÃO rouba foco de formulário de criação mais recente
      fireEvent.click(newJourneyButton);
      act(() => {
        flushAnimationFrames();
      });
      fireEvent.change(screen.getByLabelText(/nome da jornada/i), {
        target: { value: "Jornada Lenta Anterior" },
      });
      fireEvent.submit(screen.getByLabelText(/nome da jornada/i).closest("form")!);

      // Cancela pelo cabeçalho, reabre novo formulário e mantém foco no input mais recente
      fireEvent.click(screen.getAllByRole("button", { name: /^cancelar$/i })[0]);
      fireEvent.click(newJourneyButton);
      act(() => {
        flushAnimationFrames();
      });
      const newerCreateInput = screen.getByLabelText(/nome da jornada/i);
      newerCreateInput.focus();
      expect(document.activeElement).toBe(newerCreateInput);

      await act(async () => {
        slowCreateDeferred.resolve({
          ok: true,
          status: 201,
          json: async () => createdSlow,
        });
      });
      act(() => {
        flushAnimationFrames();
      });
      expect(document.activeElement).toBe(newerCreateInput);
    } finally {
      rafSpy.mockRestore();
    }
  });

  it("P2-7a: reabrir a mesma jornada durante PATCH pendente com GET obsoleto sincroniza automaticamente o formulário limpo quando o PATCH conclui, evitando sobrescrita posterior", async () => {
    const patch1Deferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const persistedV2: JourneyRecord = {
      ...SIBIPIRUNA_JOURNEYS[0],
      name: "Jornada Sibipiruna 1 Persistida V2",
      description: "Descrição persistida V2",
      status: "active",
      updated_at: "2026-12-11T19:30:00+00:00",
    };

    const patchPayloads: Array<{ name: string; description: string; status: string }> = [];
    let patchCallCount = 0;

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`) && init?.method === "PATCH") {
        patchCallCount += 1;
        patchPayloads.push(JSON.parse(String(init.body)));
        if (patchCallCount === 1) {
          return patch1Deferred.promise;
        }
        const secondPayload = patchPayloads[patchPayloads.length - 1];
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            ...persistedV2,
            ...secondPayload,
            updated_at: "2026-12-11T19:31:00+00:00",
          }),
        });
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        // GET de detalhes retorna snapshot antigo (V1) antes do PATCH commitar
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Abre Jornada 1, edita para V2 e inicia PATCH (pendente)
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const editInput = await screen.findByLabelText(/nome da jornada/i);
    fireEvent.change(editInput, { target: { value: "Jornada Sibipiruna 1 Persistida V2" } });
    fireEvent.change(screen.getByLabelText(/descrição da jornada/i), {
      target: { value: "Descrição persistida V2" },
    });
    fireEvent.submit(editInput.closest("form")!);
    expect(patchCallCount).toBe(1);

    // 2. Fecha e reabre a mesma jornada enquanto PATCH está pendente (GET retorna V1 antigo)
    fireEvent.click(screen.getByRole("button", { name: /fechar jornada/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const reopenedName = await screen.findByLabelText(/nome da jornada/i);
    expect(reopenedName).toHaveValue("Jornada Sibipiruna 1");
    expect(screen.getByRole("button", { name: /salvando/i })).toBeDisabled();

    // 3. PATCH conclui com V2: como o formulário reaberto está limpo, deve sincronizar automaticamente para V2
    await act(async () => {
      patch1Deferred.resolve({
        ok: true,
        status: 200,
        json: async () => persistedV2,
      });
    });

    await waitFor(() => {
      expect(screen.getByLabelText(/nome da jornada/i)).toHaveValue(
        "Jornada Sibipiruna 1 Persistida V2",
      );
    });
    expect(screen.getByLabelText(/descrição da jornada/i)).toHaveValue("Descrição persistida V2");
    expect(screen.getByRole("button", { name: /salvar jornada/i })).not.toBeDisabled();

    // 4. Salvamento posterior alterando apenas a situação deve preservar o nome/descrição de V2 (sem sobrescrever com V1)
    fireEvent.change(screen.getByLabelText(/situação da jornada/i), {
      target: { value: "inactive" },
    });
    fireEvent.submit(screen.getByLabelText(/nome da jornada/i).closest("form")!);

    await waitFor(() => {
      expect(patchCallCount).toBe(2);
    });
    expect(patchPayloads[1]).toEqual({
      name: "Jornada Sibipiruna 1 Persistida V2",
      description: "Descrição persistida V2",
      status: "inactive",
    });
  });

  it("P2-7b: ao reabrir durante PATCH pendente e editar sobre base obsoleta, preserva o rascunho do usuário, sinaliza versão mais recente e permite sincronizar explicitamente", async () => {
    const patchDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const persistedV2: JourneyRecord = {
      ...SIBIPIRUNA_JOURNEYS[0],
      name: "Jornada Sibipiruna 1 Persistida V2",
      description: "Descrição persistida V2",
      status: "active",
      updated_at: "2026-12-11T19:35:00+00:00",
    };

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`) && init?.method === "PATCH") {
        return patchDeferred.promise;
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Inicia PATCH para V2
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const editInput = await screen.findByLabelText(/nome da jornada/i);
    fireEvent.change(editInput, { target: { value: "Jornada Sibipiruna 1 Persistida V2" } });
    fireEvent.submit(editInput.closest("form")!);

    // 2. Fecha, reabre (GET traz V1) e edita descrição localmente enquanto PATCH ainda está em voo
    fireEvent.click(screen.getByRole("button", { name: /fechar jornada/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const reopenedDescription = await screen.findByLabelText(/descrição da jornada/i);
    fireEvent.change(reopenedDescription, { target: { value: "Rascunho Local Sobre V1" } });

    // 3. PATCH conclui com V2: NÃO pode descartar silenciosamente o rascunho do usuário e DEVE alertar sobre base desatualizada
    await act(async () => {
      patchDeferred.resolve({
        ok: true,
        status: 200,
        json: async () => persistedV2,
      });
    });

    expect(
      await screen.findByText(/uma versão mais recente desta jornada foi salva/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/descrição da jornada/i)).toHaveValue("Rascunho Local Sobre V1");

    // 4. Usuário pode sincronizar explicitamente para a versão persistida mais recente
    fireEvent.click(screen.getByRole("button", { name: /carregar versão mais recente/i }));
    expect(screen.getByLabelText(/nome da jornada/i)).toHaveValue(
      "Jornada Sibipiruna 1 Persistida V2",
    );
    expect(screen.getByLabelText(/descrição da jornada/i)).toHaveValue("Descrição persistida V2");
    expect(screen.queryByRole("button", { name: /carregar versão mais recente/i })).not.toBeInTheDocument();
  });

  it("Invariante 1 (GET de detalhes antigo após PATCH): resposta atrasada de GET de detalhes nunca sobrescreve dados mais recentes já persistidos pelo PATCH", async () => {
    const patchDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();
    const staleDetailGetDeferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const persistedV2: JourneyRecord = {
      ...SIBIPIRUNA_JOURNEYS[0],
      name: "Jornada Sibipiruna 1 Mais Recente",
      description: "Persistida pelo PATCH antes do GET antigo voltar",
      updated_at: "2026-12-11T19:40:00+00:00",
    };

    let detailGetCount = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`) && init?.method === "PATCH") {
        return patchDeferred.promise;
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        detailGetCount += 1;
        if (detailGetCount === 1) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => SIBIPIRUNA_JOURNEYS[0],
          });
        }
        return staleDetailGetDeferred.promise;
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Abre Jornada 1 e inicia PATCH para V2
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const editInput = await screen.findByLabelText(/nome da jornada/i);
    fireEvent.change(editInput, { target: { value: "Jornada Sibipiruna 1 Mais Recente" } });
    fireEvent.submit(editInput.closest("form")!);

    // 2. Fecha e solicita reabertura da Jornada 1 (GET #2 inicia ANTES do PATCH concluir)
    fireEvent.click(screen.getByRole("button", { name: /fechar jornada/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    expect(detailGetCount).toBe(2);

    // 3. PATCH conclui PRIMEIRO com V2
    await act(async () => {
      patchDeferred.resolve({
        ok: true,
        status: 200,
        json: async () => persistedV2,
      });
    });

    expect(await screen.findByText("Jornada Sibipiruna 1 Mais Recente")).toBeInTheDocument();

    // 4. GET #2 atrasado chega DEPOIS com V1 antigo: editor deve abrir com V2 (nunca regredir para V1)
    await act(async () => {
      staleDetailGetDeferred.resolve({
        ok: true,
        status: 200,
        json: async () => SIBIPIRUNA_JOURNEYS[0],
      });
    });

    expect(await screen.findByLabelText(/nome da jornada/i)).toHaveValue(
      "Jornada Sibipiruna 1 Mais Recente",
    );
    expect(screen.getByLabelText(/descrição da jornada/i)).toHaveValue(
      "Persistida pelo PATCH antes do GET antigo voltar",
    );
  });

  it("Cancelamento durante requisição de detalhes: fechar painel enquanto GET de outra jornada está pendente impede reabertura indesejada", async () => {
    const detail2Deferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`)) {
        return detail2Deferred.promise;
      }
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // 1. Abre Jornada 1, dispara abertura da Jornada 2 (pendente) e fecha o painel antes da resposta
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    expect(await screen.findByLabelText(/nome da jornada/i)).toHaveValue("Jornada Sibipiruna 1");

    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[1]);
    fireEvent.click(screen.getByRole("button", { name: /fechar jornada/i }));

    // 2. Resposta atrasada da Jornada 2 chega depois do fechamento: não deve reabrir o painel
    await act(async () => {
      detail2Deferred.resolve({
        ok: true,
        status: 200,
        json: async () => SIBIPIRUNA_JOURNEYS[1],
      });
    });

    expect(
      screen.queryByRole("heading", { name: /consulta e edição da jornada/i }),
    ).not.toBeInTheDocument();
  });
});

describe("JourneysSection - Reaplicar filtro", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Reaplicar filtro via fireEvent.change (todos e cliente) não dispara novo GET e preserva rascunho", async () => {
    let listGetCount = 0;

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[0].id}`)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => SIBIPIRUNA_JOURNEYS[0],
        });
      }
      listGetCount += 1;
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA, CLIENT_VAZIO]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();
    expect(listGetCount).toBe(1);

    const filterSelect = screen.getByLabelText(/filtrar por cliente/i);

    // Reaplica "" (todos, mesmo valor inicial)
    fireEvent.change(filterSelect, { target: { value: "" } });
    expect(listGetCount).toBe(1);
    expect(screen.queryByText(/carregando jornadas/i)).not.toBeInTheDocument();

    // Seleciona cliente específico
    fireEvent.change(filterSelect, { target: { value: CLIENT_SIBIPIRUNA.id } });
    await waitFor(() => {
      expect(listGetCount).toBe(2);
    });
    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    // Abre Jornada 1 e altera rascunho antes de reaplicar o mesmo cliente
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[0]);
    const nameInput = await screen.findByLabelText(/nome da jornada/i);
    fireEvent.change(nameInput, { target: { value: "Rascunho Preservado" } });

    // Reaplica o mesmo cliente: não deve disparar GET e deve preservar rascunho
    fireEvent.change(filterSelect, { target: { value: CLIENT_SIBIPIRUNA.id } });
    expect(listGetCount).toBe(2);
    expect(screen.getByLabelText(/nome da jornada/i)).toHaveValue("Rascunho Preservado");
    expect(screen.queryByText(/carregando jornadas/i)).not.toBeInTheDocument();
  });

  it("Reaplicar filtro via fireEvent.change não aborta detalhe em voo", async () => {
    const detail2Deferred = createDeferred<{
      ok: boolean;
      status: number;
      json: () => Promise<JourneyRecord>;
    }>();
    let listGetCount = 0;
    let detail2Signal: AbortSignal | undefined;

    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/api/journeys/${SIBIPIRUNA_JOURNEYS[1].id}`)) {
        detail2Signal = init?.signal ?? undefined;
        return detail2Deferred.promise;
      }
      listGetCount += 1;
      return Promise.resolve(jsonResponse(SIBIPIRUNA_JOURNEYS));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JourneysSection
        accessToken="synthetic-token"
        apiBaseUrl=""
        clients={[CLIENT_SIBIPIRUNA, CLIENT_VAZIO]}
      />,
    );

    expect(await screen.findByText("Jornada Sibipiruna 1")).toBeInTheDocument();

    const filterSelect = screen.getByLabelText(/filtrar por cliente/i);
    fireEvent.change(filterSelect, { target: { value: CLIENT_SIBIPIRUNA.id } });
    await waitFor(() => {
      expect(listGetCount).toBe(2);
    });

    // Dispara detalhe em voo da Jornada 2
    fireEvent.click(screen.getAllByRole("button", { name: /abrir e editar jornada/i })[1]);
    expect(detail2Signal).toBeDefined();
    expect(detail2Signal?.aborted).toBe(false);

    // Reaplica o mesmo cliente: não deve disparar GET nem abortar o detalhe em voo
    fireEvent.change(filterSelect, { target: { value: CLIENT_SIBIPIRUNA.id } });
    expect(listGetCount).toBe(2);
    expect(detail2Signal?.aborted).toBe(false);
    expect(screen.queryByText(/carregando jornadas/i)).not.toBeInTheDocument();

    await act(async () => {
      detail2Deferred.resolve({
        ok: true,
        status: 200,
        json: async () => SIBIPIRUNA_JOURNEYS[1],
      });
    });
  });

  it("Reaplicar filtro no reducer: FILTER_CHANGED com mesmo filterClientId retorna mesmo estado inclusive em erro e pendência", () => {
    const errorState = {
      ...initialJourneysState,
      list: {
        ...initialJourneysState.list,
        filterClientId: CLIENT_SIBIPIRUNA.id,
        status: "error" as const,
        errorMessage: "Erro sintético ao carregar jornadas",
      },
    };
    const nextFromError = journeysReducer(errorState, {
      type: "FILTER_CHANGED",
      filterClientId: CLIENT_SIBIPIRUNA.id,
    });
    expect(nextFromError).toBe(errorState);

    const loadingState = {
      ...initialJourneysState,
      list: {
        ...initialJourneysState.list,
        filterClientId: "",
        status: "loading" as const,
        errorMessage: "",
      },
    };
    const nextFromLoading = journeysReducer(loadingState, {
      type: "FILTER_CHANGED",
      filterClientId: "",
    });
    expect(nextFromLoading).toBe(loadingState);
  });
});
