import { expect, test, type Page } from "@playwright/test";

type ClientItem = {
  id: string;
  name: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

type JourneyItem = {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

const userId = "00000000-0000-4000-8000-00000000c101";
const accessToken = "synthetic-consultant-token";

async function mockAuthenticatedConsultant(
  page: Page,
  initialClients: ClientItem[] = [],
  options?: { canInviteConsultants?: boolean; initialJourneys?: JourneyItem[] },
) {
  const clients: ClientItem[] = [...initialClients];
  const journeys: JourneyItem[] = [...(options?.initialJourneys ?? [])];

  await page.route("**/api/consultant/setup-status", (route) =>
    route.fulfill({ json: { available: false } }),
  );
  await page.route("**/api/invitations/platform", (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await page.route("**/api/session", (route) =>
    route.fulfill({
      json: {
        identity: {
          display_name: "Consultor A Sintético",
          email: "consultor-a@example.invalid",
        },
        is_consultant: true,
        can_invite_consultants: options?.canInviteConsultants ?? true,
        setup_available: false,
      },
    }),
  );
  await page.route("**/auth/v1/token*", (route) =>
    route.fulfill({
      json: {
        access_token: accessToken,
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: "synthetic-refresh-token",
        user: {
          id: userId,
          aud: "authenticated",
          role: "authenticated",
          email: "consultor-a@example.invalid",
          app_metadata: { provider: "email", providers: ["email"] },
          user_metadata: { display_name: "Consultor A Sintético" },
        },
      },
    }),
  );
  await page.route("**/api/clients", async (route) => {
    const method = route.request().method();
    if (method === "GET") {
      await route.fulfill({ json: { items: clients } });
      return;
    }
    if (method === "POST") {
      const body = route.request().postDataJSON() as { name?: string };
      const trimmed = (body.name ?? "").trim();
      if (!trimmed) {
        await route.fulfill({ status: 422, json: { detail: "invalid_client_name" } });
        return;
      }
      const created: ClientItem = {
        id: `00000000-0000-4000-8000-00000000d00${clients.length + 1}`,
        name: trimmed,
        status: "active",
        created_at: "2026-12-10T17:10:00+00:00",
        updated_at: "2026-12-10T17:10:00+00:00",
      };
      clients.unshift(created);
      await route.fulfill({ status: 201, json: created });
      return;
    }
    await route.fallback();
  });
  await page.route("**/api/clients/*", async (route) => {
    const url = route.request().url();
    const clientId = url.split("/api/clients/")[1]?.split("?")[0] ?? "";
    const index = clients.findIndex((item) => item.id === clientId);
    if (index === -1) {
      await route.fulfill({ status: 403, json: { detail: "client_access_denied" } });
      return;
    }
    if (route.request().method() === "GET") {
      await route.fulfill({ json: clients[index] });
      return;
    }
    if (route.request().method() === "PATCH") {
      const body = route.request().postDataJSON() as {
        name?: string;
        status?: "active" | "inactive";
      };
      const nextName = body.name !== undefined ? body.name.trim() : clients[index].name;
      if (!nextName) {
        await route.fulfill({ status: 422, json: { detail: "invalid_client_name" } });
        return;
      }
      clients[index] = {
        ...clients[index],
        name: nextName,
        status: body.status ?? clients[index].status,
        updated_at: "2026-12-10T17:20:00+00:00",
      };
      await route.fulfill({ json: clients[index] });
      return;
    }
    await route.fallback();
  });
  await page.route("**/api/journeys**", async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    const method = route.request().method();

    if (pathname.endsWith("/api/journeys")) {
      if (method === "GET") {
        const filterClientId = url.searchParams.get("client_id");
        const filtered = filterClientId
          ? journeys.filter((item) => item.client_id === filterClientId)
          : journeys;
        await route.fulfill({ json: { items: filtered } });
        return;
      }
      if (method === "POST") {
        const body = route.request().postDataJSON() as {
          client_id?: string;
          name?: string;
          description?: string;
        };
        const targetClient = clients.find((item) => item.id === body.client_id);
        if (!targetClient) {
          await route.fulfill({ status: 403, json: { detail: "client_access_denied" } });
          return;
        }
        const trimmedName = (body.name ?? "").trim();
        if (!trimmedName) {
          await route.fulfill({ status: 422, json: { detail: "invalid_journey_data" } });
          return;
        }
        const created: JourneyItem = {
          id: `00000000-0000-4000-8000-00000000e00${journeys.length + 1}`,
          client_id: targetClient.id,
          client_name: targetClient.name,
          name: trimmedName,
          description: (body.description ?? "").trim(),
          status: "active",
          created_at: "2026-12-11T15:10:00+00:00",
          updated_at: "2026-12-11T15:10:00+00:00",
        };
        journeys.unshift(created);
        await route.fulfill({ status: 201, json: created });
        return;
      }
    }

    const journeyId = pathname.split("/api/journeys/")[1] ?? "";
    const index = journeys.findIndex((item) => item.id === journeyId);
    if (index === -1) {
      await route.fulfill({ status: 403, json: { detail: "journey_access_denied" } });
      return;
    }
    if (method === "GET") {
      await route.fulfill({ json: journeys[index] });
      return;
    }
    if (method === "PATCH") {
      const body = route.request().postDataJSON() as {
        name?: string;
        description?: string;
        status?: "active" | "inactive";
      };
      const nextName = body.name !== undefined ? body.name.trim() : journeys[index].name;
      if (!nextName) {
        await route.fulfill({ status: 422, json: { detail: "invalid_journey_data" } });
        return;
      }
      journeys[index] = {
        ...journeys[index],
        name: nextName,
        description:
          body.description !== undefined ? body.description.trim() : journeys[index].description,
        status: body.status ?? journeys[index].status,
        updated_at: "2026-12-11T15:20:00+00:00",
      };
      await route.fulfill({ json: journeys[index] });
      return;
    }
    await route.fallback();
  });
}

async function signInAsConsultant(page: Page) {
  await page.goto("/");
  await page.getByLabel(/e-mail/i).fill("consultor-a@example.invalid");
  await page.getByLabel(/senha/i).fill("Synthetic-password-42");
  await page.getByRole("button", { name: /entrar/i }).click();
  await expect(page.getByRole("heading", { name: /área da consultoria/i })).toBeVisible();
}

test.describe("T061 Parcela A - Gerenciamento de clientes (Recorte 2)", () => {
  test("cadastra, lista, consulta e atualiza cliente autorizado com validação acessível", async ({
    page,
  }) => {
    await mockAuthenticatedConsultant(page, []);
    await signInAsConsultant(page);

    await expect(page.getByRole("heading", { name: /clientes autorizados/i })).toBeVisible();
    await expect(page.getByText(/nenhum cliente autorizado cadastrado/i)).toBeVisible();

    // Valida erro de nome em branco sem depender apenas de cor
    await page.getByRole("button", { name: /novo cliente/i }).click();
    const nameInput = page.getByLabel(/nome do cliente/i);
    await nameInput.fill("   ");
    await page.getByRole("button", { name: /cadastrar cliente/i }).click();
    await expect(page.getByRole("alert")).toContainText(/informe o nome do cliente/i);

    // Cadastro válido
    await nameInput.fill("Indústria Alpha Sintética");
    await page.getByRole("button", { name: /cadastrar cliente/i }).click();

    await expect(
      page.locator('[data-vsm-client-list="authorized"]').getByText("Indústria Alpha Sintética"),
    ).toBeVisible();
    await expect(page.getByText(/cliente cadastrado com sucesso/i)).toBeVisible();

    // Consulta e atualização do cliente autorizado
    await page.getByRole("button", { name: /consultar e editar/i }).click();
    const editNameInput = page.getByLabel(/nome do cliente/i);
    await expect(editNameInput).toHaveValue("Indústria Alpha Sintética");
    await editNameInput.fill("Indústria Alpha Atualizada");
    await page.getByLabel(/situação do cliente/i).selectOption("inactive");
    await page.getByRole("button", { name: /salvar alterações/i }).click();

    await expect(
      page.locator('[data-vsm-client-list="authorized"]').getByText("Indústria Alpha Atualizada"),
    ).toBeVisible();
    await expect(page.locator('[data-vsm-client-status="inactive"]')).toContainText(/inativo/i);
    await expect(page.getByText(/cliente atualizado com sucesso/i)).toBeVisible();
  });

  test("exibe apenas clientes autorizados e mantém Design System, foco visível e responsividade", async ({
    page,
  }) => {
    await mockAuthenticatedConsultant(page, [
      {
        id: "00000000-0000-4000-8000-00000000d001",
        name: "Cliente Autorizado Alpha",
        status: "active",
        created_at: "2026-12-10T17:00:00+00:00",
        updated_at: "2026-12-10T17:00:00+00:00",
      },
    ]);

    await page.setViewportSize({ width: 1280, height: 800 });
    await signInAsConsultant(page);

    await expect(
      page.locator('[data-vsm-client-list="authorized"]').getByText("Cliente Autorizado Alpha"),
    ).toBeVisible();
    await expect(page.getByText("Cliente Não Autorizado Beta")).toHaveCount(0);

    // Verifica preservação dos tokens institucionais e selo de status com ícone + texto
    const governanceToken = await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--vsm-brand-governance")
        .trim()
        .toUpperCase(),
    );
    expect(governanceToken).toBe("#3997F0");

    const statusBadge = page.locator('[data-vsm-client-status="active"]').first();
    await expect(statusBadge).toBeVisible();
    await expect(statusBadge).toContainText(/ativo/i);
    await expect(statusBadge.locator("svg")).toHaveCount(1);

    // Verifica responsividade sem overflow horizontal em desktop e mobile
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(viewport);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow, `Overflow horizontal em ${viewport.width}x${viewport.height}`).toBe(
        false,
      );
    }

    // Verifica foco visível por teclado nos controles de gerenciamento de clientes
    const newClientButton = page.getByRole("button", { name: /novo cliente/i });
    await newClientButton.focus();
    await page.keyboard.press("Tab");
    const focusCheck = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const style = getComputedStyle(el);
      return {
        tag: el.tagName,
        matchesFocusVisible: el.matches(":focus-visible"),
        hasIndicator:
          (style.outlineStyle !== "none" && style.outlineWidth !== "0px") ||
          (style.boxShadow !== "none" && style.boxShadow !== ""),
      };
    });
    expect(focusCheck).not.toBeNull();
    expect(focusCheck!.hasIndicator).toBe(true);
  });

  test("gerencia foco por teclado ao abrir, navegar e fechar a edição de clientes em mobile e desktop", async ({
    page,
  }) => {
    const twoClients: ClientItem[] = [
      {
        id: "00000000-0000-4000-8000-00000000d001",
        name: "Cliente Alpha Foco",
        status: "active",
        created_at: "2026-12-10T17:00:00+00:00",
        updated_at: "2026-12-10T17:00:00+00:00",
      },
      {
        id: "00000000-0000-4000-8000-00000000d002",
        name: "Cliente Beta Foco",
        status: "active",
        created_at: "2026-12-10T17:05:00+00:00",
        updated_at: "2026-12-10T17:05:00+00:00",
      },
    ];

    await mockAuthenticatedConsultant(page, twoClients);
    await page.setViewportSize({ width: 375, height: 812 });
    await signInAsConsultant(page);

    for (const viewport of [
      { width: 375, height: 812 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);

      const firstInspectButton = page
        .locator("li", { hasText: "Cliente Alpha Foco" })
        .getByRole("button", { name: /consultar e editar/i });
      await expect(firstInspectButton).toBeVisible();

      // Aciona Consultar e editar com Enter pelo teclado
      await firstInspectButton.focus();
      await page.keyboard.press("Enter");

      const editNameInput = page.getByLabel(/nome do cliente/i);
      await expect(editNameInput).toBeVisible();
      await expect(editNameInput).toHaveValue("Cliente Alpha Foco");

      // Foco deve estar diretamente no formulário aberto (campo Nome do cliente), sem pular para outro cliente
      await expect(editNameInput).toBeFocused();

      // Próximo Tab deve seguir em ordem lógica para Situação do cliente, Salvar alterações e Cancelar
      await page.keyboard.press("Tab");
      const statusSelect = page.getByLabel(/situação do cliente/i);
      await expect(statusSelect).toBeFocused();

      await page.keyboard.press("Tab");
      const saveButton = page.getByRole("button", { name: /salvar alterações/i });
      await expect(saveButton).toBeFocused();

      await page.keyboard.press("Tab");
      const cancelButton = page.getByRole("button", { name: /^cancelar$/i });
      await expect(cancelButton).toBeFocused();

      // Shift+Tab deve percorrer na ordem inversa até Fechar edição
      await page.keyboard.press("Shift+Tab");
      await expect(saveButton).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(statusSelect).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(editNameInput).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(page.getByRole("button", { name: /fechar edição/i })).toBeFocused();

      // Acionar Fechar edição com Enter deve retornar o foco ao botão Consultar e editar de origem
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: /consulta e edição do cliente/i })).toHaveCount(
        0,
      );
      await expect(firstInspectButton).toBeFocused();
    }
  });
});

test.describe("T061 Parcela B - Gerenciamento de jornadas (Recorte 3)", () => {
  test("cria múltiplas jornadas no mesmo cliente sem exigir Governança/Operacional, filtra, consulta e atualiza", async ({
    page,
  }) => {
    const clients: ClientItem[] = [
      {
        id: "00000000-0000-4000-8000-00000000d001",
        name: "Indústria Alpha Sintética",
        status: "active",
        created_at: "2026-12-10T17:00:00+00:00",
        updated_at: "2026-12-10T17:00:00+00:00",
      },
      {
        id: "00000000-0000-4000-8000-00000000d002",
        name: "Serviços Beta Sintéticos",
        status: "active",
        created_at: "2026-12-10T17:05:00+00:00",
        updated_at: "2026-12-10T17:05:00+00:00",
      },
    ];
    await mockAuthenticatedConsultant(page, clients, { initialJourneys: [] });
    await signInAsConsultant(page);

    await expect(page.getByRole("heading", { name: /jornadas autorizadas/i })).toBeVisible();
    await expect(page.getByText(/nenhuma jornada autorizada cadastrada/i)).toBeVisible();

    // Validação acessível de nome em branco
    await page.getByRole("button", { name: /nova jornada/i }).click();
    await page.getByLabel(/cliente da jornada/i).selectOption(clients[0].id);
    await page.getByLabel(/nome da jornada/i).fill("   ");
    await page.getByRole("button", { name: /criar jornada/i }).click();
    await expect(page.getByRole("alert")).toContainText(/informe o nome da jornada/i);

    // Criação da 1ª jornada sem exigir Governança ou Operacional (AC38)
    await page.getByLabel(/nome da jornada/i).fill("Jornada Fluxo Comercial");
    await page
      .getByLabel(/descrição da jornada/i)
      .fill("Mapeamento do atendimento e fechamento comercial.");
    await page.getByRole("button", { name: /criar jornada/i }).click();

    await expect(
      page.locator('[data-vsm-journey-list="authorized"]').getByText("Jornada Fluxo Comercial", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(/jornada criada com sucesso: jornada fluxo comercial\./i),
    ).toBeVisible();

    // Criação da 2ª jornada para o mesmo cliente (AC15)
    await page.getByRole("button", { name: /nova jornada/i }).click();
    await page.getByLabel(/cliente da jornada/i).selectOption(clients[0].id);
    await page.getByLabel(/nome da jornada/i).fill("Jornada Fluxo Operacional");
    await page.getByRole("button", { name: /criar jornada/i }).click();

    const journeyItems = page.locator('[data-vsm-journey-list="authorized"] > li');
    await expect(journeyItems).toHaveCount(2);

    // Filtro por cliente exibe apenas jornadas do cliente filtrado
    await page.getByLabel(/filtrar por cliente/i).selectOption(clients[1].id);
    await expect(page.getByText(/nenhuma jornada encontrada para este cliente/i)).toBeVisible();

    await page.getByLabel(/filtrar por cliente/i).selectOption(clients[0].id);
    await expect(journeyItems).toHaveCount(2);

    // Consulta e edição da jornada
    await page
      .locator('[data-vsm-journey-list="authorized"] > li', { hasText: "Jornada Fluxo Comercial" })
      .getByRole("button", { name: /abrir e editar jornada/i })
      .click();

    const editName = page.getByLabel(/nome da jornada/i);
    await expect(editName).toHaveValue("Jornada Fluxo Comercial");
    await editName.fill("Jornada Comercial Atualizada");
    await page.getByLabel(/descrição da jornada/i).fill("Descrição atualizada por consultor associado.");
    await page.getByLabel(/situação da jornada/i).selectOption("inactive");
    await page.getByRole("button", { name: /salvar jornada/i }).click();

    await expect(
      page
        .locator('[data-vsm-journey-list="authorized"]')
        .getByText("Jornada Comercial Atualizada", { exact: true }),
    ).toBeVisible();
    await expect(page.locator('[data-vsm-journey-status="inactive"]')).toContainText(/inativa/i);
    await expect(
      page.getByText(/jornada atualizada com sucesso: jornada comercial atualizada\./i),
    ).toBeVisible();
  });

  test("preserva foco por teclado na edição de jornadas, Design System e responsividade em mobile e desktop", async ({
    page,
  }) => {
    const clients: ClientItem[] = [
      {
        id: "00000000-0000-4000-8000-00000000d001",
        name: "Cliente Alpha Foco",
        status: "active",
        created_at: "2026-12-10T17:00:00+00:00",
        updated_at: "2026-12-10T17:00:00+00:00",
      },
    ];
    const journeys: JourneyItem[] = [
      {
        id: "00000000-0000-4000-8000-00000000e001",
        client_id: clients[0].id,
        client_name: clients[0].name,
        name: "Jornada Alpha Foco 1",
        description: "Descrição 1",
        status: "active",
        created_at: "2026-12-11T15:00:00+00:00",
        updated_at: "2026-12-11T15:00:00+00:00",
      },
      {
        id: "00000000-0000-4000-8000-00000000e002",
        client_id: clients[0].id,
        client_name: clients[0].name,
        name: "Jornada Alpha Foco 2",
        description: "Descrição 2",
        status: "active",
        created_at: "2026-12-11T15:05:00+00:00",
        updated_at: "2026-12-11T15:05:00+00:00",
      },
    ];

    await mockAuthenticatedConsultant(page, clients, { initialJourneys: journeys });
    await page.setViewportSize({ width: 375, height: 812 });
    await signInAsConsultant(page);

    for (const viewport of [
      { width: 375, height: 812 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow, `Overflow horizontal em ${viewport.width}x${viewport.height}`).toBe(
        false,
      );

      const firstJourneyButton = page
        .locator('[data-vsm-journey-list="authorized"] > li', { hasText: "Jornada Alpha Foco 1" })
        .getByRole("button", { name: /abrir e editar jornada/i });
      await expect(firstJourneyButton).toBeVisible();

      await firstJourneyButton.focus();
      await page.keyboard.press("Enter");

      const editNameInput = page.getByLabel(/nome da jornada/i);
      await expect(editNameInput).toBeVisible();
      await expect(editNameInput).toBeFocused();

      await page.keyboard.press("Tab");
      await expect(page.getByLabel(/descrição da jornada/i)).toBeFocused();

      await page.keyboard.press("Tab");
      await expect(page.getByLabel(/situação da jornada/i)).toBeFocused();

      await page.keyboard.press("Tab");
      await expect(page.getByRole("button", { name: /salvar jornada/i })).toBeFocused();

      await page.keyboard.press("Tab");
      const cancelJourneyButton = page
        .locator('section[aria-label="Consulta e edição da jornada"]')
        .getByRole("button", { name: /^cancelar$/i });
      await expect(cancelJourneyButton).toBeFocused();

      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("heading", { name: /consulta e edição da jornada/i }),
      ).toHaveCount(0);
      await expect(firstJourneyButton).toBeFocused();
    }
  });

  test("mantém consistência do filtro por cliente diante de respostas fora de ordem e alternância rápida", async ({
    page,
  }) => {
    const clientWithJourneys: ClientItem = {
      id: "00000000-0000-4000-8000-00000000d011",
      name: "Cliente Sintético Sibipiruna",
      status: "active",
      created_at: "2026-12-10T17:00:00+00:00",
      updated_at: "2026-12-10T17:00:00+00:00",
    };
    const clientWithoutJourneys: ClientItem = {
      id: "00000000-0000-4000-8000-00000000d012",
      name: "Cliente Sintético Sem Jornadas",
      status: "active",
      created_at: "2026-12-10T17:05:00+00:00",
      updated_at: "2026-12-10T17:05:00+00:00",
    };
    const sibipirunaJourneys: JourneyItem[] = [
      {
        id: "00000000-0000-4000-8000-00000000e011",
        client_id: clientWithJourneys.id,
        client_name: clientWithJourneys.name,
        name: "Jornada Sibipiruna Alpha",
        description: "Primeira jornada",
        status: "active",
        created_at: "2026-12-11T15:00:00+00:00",
        updated_at: "2026-12-11T15:00:00+00:00",
      },
      {
        id: "00000000-0000-4000-8000-00000000e012",
        client_id: clientWithJourneys.id,
        client_name: clientWithJourneys.name,
        name: "Jornada Sibipiruna Beta",
        description: "Segunda jornada",
        status: "active",
        created_at: "2026-12-11T15:05:00+00:00",
        updated_at: "2026-12-11T15:05:00+00:00",
      },
    ];

    await mockAuthenticatedConsultant(page, [clientWithJourneys, clientWithoutJourneys], {
      initialJourneys: sibipirunaJourneys,
    });

    // Controla deterministicamente a ordem de resposta: o filtro do cliente vazio fica retido
    // até depois que o filtro de Sibipiruna responder.
    let releaseEmptyClientResponse!: () => void;
    let markEmptyClientRequested!: () => void;
    const emptyClientRequested = new Promise<void>((resolve) => {
      markEmptyClientRequested = resolve;
    });
    const emptyClientGate = new Promise<void>((resolve) => {
      releaseEmptyClientResponse = resolve;
    });

    await page.route("**/api/journeys?*", async (route) => {
      const url = new URL(route.request().url());
      const filterClientId = url.searchParams.get("client_id");
      if (filterClientId === clientWithoutJourneys.id) {
        markEmptyClientRequested();
        await emptyClientGate;
        await route.fulfill({ json: { items: [] } });
        return;
      }
      if (filterClientId === clientWithJourneys.id) {
        await route.fulfill({ json: { items: sibipirunaJourneys } });
        return;
      }
      await route.fallback();
    });

    await signInAsConsultant(page);
    await expect(page.getByText("Jornada Sibipiruna Alpha")).toBeVisible();

    const filterSelect = page.getByLabel(/filtrar por cliente/i);

    // Alterna para cliente vazio (lento) e rapidamente para Sibipiruna (rápido)
    await filterSelect.selectOption(clientWithoutJourneys.id);
    await emptyClientRequested;
    await filterSelect.selectOption(clientWithJourneys.id);

    await expect(page.getByText("Jornada Sibipiruna Alpha")).toBeVisible();
    await expect(page.getByText("Jornada Sibipiruna Beta")).toBeVisible();

    // Libera a resposta atrasada do cliente vazio: NÃO pode sobrescrever Sibipiruna
    releaseEmptyClientResponse();
    await page.waitForTimeout(150);

    await expect(filterSelect).toHaveValue(clientWithJourneys.id);
    await expect(page.locator('[data-vsm-journey-list="authorized"] > li')).toHaveCount(2);
    await expect(page.getByText("Jornada Sibipiruna Alpha")).toBeVisible();
    await expect(page.getByText("Jornada Sibipiruna Beta")).toBeVisible();
    await expect(page.getByText(/nenhuma jornada encontrada para este cliente/i)).toHaveCount(0);
  });
});
