import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "../../../src/i18n";
import type { ClientRecord } from "../../../src/pages/management/ClientsSection";
import {
  JourneysSection,
  type JourneyRecord,
} from "../../../src/pages/management/JourneysSection";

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
});
