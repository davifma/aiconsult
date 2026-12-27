import { expect, test, type Page } from "@playwright/test";

const userId = "00000000-0000-4000-8000-000000000301";
const accessToken = "synthetic-access-token";

async function mockAuthenticatedConsultant(
  page: Page,
  options?: { canInviteConsultants?: boolean },
) {
  await page.route("**/api/consultant/setup-status", (route) =>
    route.fulfill({ json: { available: false } }),
  );
  await page.route("**/api/session", (route) =>
    route.fulfill({
      json: {
        identity: {
          display_name: "Consultor Navegação",
          email: "navegacao@example.invalid",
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
          email: "navegacao@example.invalid",
          app_metadata: { provider: "email", providers: ["email"] },
          user_metadata: { display_name: "Consultor Navegação" },
        },
      },
    }),
  );
  await page.route("**/api/clients*", (route) =>
    route.fulfill({ json: { items: [], total: 0, page: 1, page_size: 20, has_more: false } }),
  );
  await page.route("**/api/journeys*", (route) =>
    route.fulfill({ json: { items: [], total: 0, page: 1, page_size: 20, has_more: false } }),
  );
  await page.route("**/api/consultants*", (route) =>
    route.fulfill({ json: { items: [], total: 0, page: 1, page_size: 20, has_more: false } }),
  );
  await page.route("**/api/invitations/platform*", (route) =>
    route.fulfill({ json: { items: [], total: 0, page: 1, page_size: 20, has_more: false } }),
  );
}

async function signInAsConsultant(page: Page, path = "/") {
  await page.goto(path);
  await page.getByLabel("E-mail").fill("navegacao@example.invalid");
  await page.getByLabel("Senha").fill("SenhaForte123!");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("navigation", { name: /navegação/i })).toBeVisible();
}

test.describe("T154/T156 - Navegação compartilhada, Visão geral e Meu perfil", () => {
  test("navega entre as 5 telas, preserva / e /visao-geral, F5 e popstate", async ({ page }) => {
    await mockAuthenticatedConsultant(page);
    await signInAsConsultant(page, "/");

    const nav = page.getByRole("navigation", { name: /navegação/i });
    const overviewLink = nav.getByRole("link", { name: "Visão geral" });
    const consultantsLink = nav.getByRole("link", { name: "Consultores" });
    const clientsLink = nav.getByRole("link", { name: "Clientes" });
    const journeysLink = nav.getByRole("link", { name: "Jornadas" });
    const profileLink = nav.getByRole("link", { name: "Meu perfil" });

    await expect(overviewLink).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();

    await profileLink.click();
    await expect(page).toHaveURL(/\/meu-perfil$/);
    await expect(profileLink).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "Meu perfil" })).toBeVisible();
    const profileRegion = page.getByRole("region", { name: "Meu perfil" });
    await expect(profileRegion.getByText("Consultor Navegação")).toBeVisible();
    await expect(profileRegion.getByText("navegacao@example.invalid")).toBeVisible();
    // Somente leitura: sem formulário de edição
    await expect(page.getByRole("button", { name: /salvar/i })).toHaveCount(0);

    // F5 mantém /meu-perfil
    await page.reload();
    await expect(page).toHaveURL(/\/meu-perfil$/);
    await expect(page.getByRole("heading", { name: "Meu perfil" })).toBeVisible();

    // Navegar para /consultores e testar popstate
    await consultantsLink.click();
    await expect(page).toHaveURL(/\/consultores/);
    await expect(consultantsLink).toHaveAttribute("aria-current", "page");

    await page.goBack();
    await expect(page).toHaveURL(/\/meu-perfil$/);
    await expect(profileLink).toHaveAttribute("aria-current", "page");

    await page.goForward();
    await expect(page).toHaveURL(/\/consultores/);
    await expect(consultantsLink).toHaveAttribute("aria-current", "page");

    // Clientes e Jornadas
    await clientsLink.click();
    await expect(page).toHaveURL(/\/clientes$/);
    await journeysLink.click();
    await expect(page).toHaveURL(/\/jornadas$/);
  });

  test("redireciona rota desconhecida para /visao-geral quando autenticado e funciona em 360px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await mockAuthenticatedConsultant(page);
    await signInAsConsultant(page, "/rota-desconhecida");

    await expect(page).toHaveURL(/\/visao-geral$/);
    await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
