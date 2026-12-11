import { expect, test, type Page } from "@playwright/test";

type ClientItem = {
  id: string;
  name: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

const userId = "00000000-0000-4000-8000-00000000c101";
const accessToken = "synthetic-consultant-token";

async function mockAuthenticatedConsultant(
  page: Page,
  initialClients: ClientItem[] = [],
  options?: { canInviteConsultants?: boolean },
) {
  const clients: ClientItem[] = [...initialClients];

  await page.route("**/api/consultant/setup-status", (route) =>
    route.fulfill({ json: { available: false } }),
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

    await expect(page.getByText("Indústria Alpha Sintética")).toBeVisible();
    await expect(page.getByText(/cliente cadastrado com sucesso/i)).toBeVisible();

    // Consulta e atualização do cliente autorizado
    await page.getByRole("button", { name: /consultar e editar/i }).click();
    const editNameInput = page.getByLabel(/nome do cliente/i);
    await expect(editNameInput).toHaveValue("Indústria Alpha Sintética");
    await editNameInput.fill("Indústria Alpha Atualizada");
    await page.getByLabel(/situação do cliente/i).selectOption("inactive");
    await page.getByRole("button", { name: /salvar alterações/i }).click();

    await expect(page.getByText("Indústria Alpha Atualizada")).toBeVisible();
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

    await expect(page.getByText("Cliente Autorizado Alpha")).toBeVisible();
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
