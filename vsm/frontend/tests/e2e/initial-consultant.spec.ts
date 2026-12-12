import { expect, test } from "@playwright/test";

const userId = "00000000-0000-4000-8000-000000000101";
const accessToken = "synthetic-access-token";

test("cadastra, configura o primeiro consultor, encerra e inicia nova sessão", async ({
  page,
}) => {
  let consultantConfigured = false;
  let passwordSignins = 0;

  await page.route("**/api/consultant/setup-status", (route) =>
    route.fulfill({ json: { available: !consultantConfigured } }),
  );
  await page.route("**/api/clients", (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await page.route("**/api/journeys**", (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await page.route("**/api/invitations/platform", (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await page.route("**/api/session", (route) => {
    return route.fulfill({
      json: {
        identity: {
          display_name: "Consultor sintético",
          email: "consultor@example.invalid",
        },
        is_consultant: consultantConfigured,
        can_invite_consultants: consultantConfigured,
        setup_available: !consultantConfigured,
      },
    });
  });
  await page.route("**/api/consultant/initial", async (route) => {
    consultantConfigured = true;
    await route.fulfill({
      status: 201,
      json: { status: "consultant_created" },
    });
  });
  await page.route("**/auth/v1/signup*", (route) =>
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
          email: "consultor@example.invalid",
          app_metadata: { provider: "email", providers: ["email"] },
          user_metadata: { display_name: "Consultor sintético" },
        },
      },
    }),
  );
  await page.route("**/auth/v1/token*", (route) => {
    passwordSignins += 1;
    return route.fulfill({
      json: {
        access_token: accessToken,
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: "synthetic-refresh-token",
        user: {
          id: userId,
          aud: "authenticated",
          role: "authenticated",
          email: "consultor@example.invalid",
          app_metadata: { provider: "email", providers: ["email"] },
          user_metadata: { display_name: "Consultor sintético" },
        },
      },
    });
  });
  await page.route("**/auth/v1/logout*", (route) =>
    route.fulfill({ status: 204, body: "" }),
  );

  await page.goto("/");

  await page.getByLabel(/nome/i).fill("Consultor sintético");
  await page.getByLabel(/e-mail/i).fill("consultor@example.invalid");
  await page.getByLabel(/senha/i).fill("Synthetic-password-42");
  await page.getByRole("button", { name: /criar conta/i }).click();

  await expect(page.getByLabel(/código de configuração/i)).toBeVisible();
  await page.getByLabel(/código de configuração/i).fill("synthetic-bootstrap-code");
  await page.getByRole("button", { name: /configurar consultoria/i }).click();
  await expect(
    page.getByRole("heading", { name: /área da consultoria/i }),
  ).toBeVisible();
  await expect(page.getByText(/permissão para incluir consultores/i)).toBeVisible();

  await page.getByRole("button", { name: /encerrar sessão/i }).click();
  await expect(page.getByRole("button", { name: /entrar/i })).toBeVisible();

  await page.getByLabel(/e-mail/i).fill("consultor@example.invalid");
  await page.getByLabel(/senha/i).fill("Synthetic-password-42");
  await page.getByRole("button", { name: /entrar/i }).click();

  await expect.poll(() => passwordSignins).toBe(1);
  await expect(
    page.getByRole("heading", { name: /área da consultoria/i }),
  ).toBeVisible();
});
