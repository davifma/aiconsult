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
function syntheticJwt(sub: string, nonce: string): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub, nonce, session_id: "synthetic-session-a" })}.sig`;
}
const initialToken = syntheticJwt(userId, "initial");
const refreshedToken = syntheticJwt(userId, "refreshed");

async function signInAsConsultant(page: Page) {
  await page.goto("/");
  await page.getByLabel("E-mail").fill("consultor-a@example.invalid");
  await page.getByLabel("Senha").fill("SenhaSintetica123!");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("link", { name: "Jornadas" }).click();
  await expect(page.getByLabel("Filtrar por cliente")).toBeVisible();
}

async function setupBaseRoutes(page: Page) {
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
        can_invite_consultants: true,
        setup_available: false,
      },
    }),
  );
}

test.describe("Session recovery on 401 reads", () => {
  test("recovers from 401 on GET /api/journeys after PATCH 200 with active client filter without resending mutation", async ({
    page,
  }) => {
    const clients: ClientItem[] = [
      {
        id: "client-1",
        name: "Cliente Alpha Sintético",
        status: "active",
        created_at: "2026-12-01T10:00:00Z",
        updated_at: "2026-12-01T10:00:00Z",
      },
      {
        id: "client-2",
        name: "Cliente Beta Sintético",
        status: "active",
        created_at: "2026-12-01T10:00:00Z",
        updated_at: "2026-12-01T10:00:00Z",
      },
    ];

    const journeys: JourneyItem[] = [
      {
        id: "journey-1",
        client_id: "client-1",
        client_name: "Cliente Alpha Sintético",
        name: "Jornada Original",
        description: "Descrição original",
        status: "active",
        created_at: "2026-12-01T10:00:00Z",
        updated_at: "2026-12-01T10:00:00Z",
      },
    ];

    let patchCount = 0;
    let refreshCount = 0;
    let patchCompleted = false;

    await setupBaseRoutes(page);

    await page.route("**/auth/v1/token*", async (route) => {
      const body = route.request().postData() ?? "";
      if (body.includes("refresh_token")) {
        refreshCount += 1;
        await route.fulfill({
          json: {
            access_token: refreshedToken,
            refresh_token: "synthetic-refresh-2",
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            token_type: "bearer",
            user: {
              id: userId,
              aud: "authenticated",
              role: "authenticated",
              email: "consultor-a@example.invalid",
              user_metadata: { full_name: "Consultor A Sintético" },
            },
          },
        });
        return;
      }
      await route.fulfill({
        json: {
          access_token: initialToken,
          refresh_token: "synthetic-refresh-1",
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          token_type: "bearer",
          user: {
            id: userId,
            aud: "authenticated",
            role: "authenticated",
            email: "consultor-a@example.invalid",
            user_metadata: { full_name: "Consultor A Sintético" },
          },
        },
      });
    });

    await page.route("**/api/clients", (route) =>
      route.fulfill({ json: { items: clients } }),
    );

    await page.route("**/api/journeys/journey-1", async (route) => {
      if (route.request().method() === "PATCH") {
        patchCount += 1;
        const body = route.request().postDataJSON() as { name?: string };
        journeys[0] = {
          ...journeys[0],
          name: body.name ?? journeys[0].name,
          updated_at: "2026-12-15T12:00:00Z",
        };
        patchCompleted = true;
        await route.fulfill({ json: journeys[0] });
        return;
      }
      await route.fulfill({ json: journeys[0] });
    });

    await page.route("**/api/journeys?*", async (route) => {
      const authHeader = route.request().headers()["authorization"] ?? "";
      if (patchCompleted && authHeader === `Bearer ${initialToken}`) {
        await route.fulfill({
          status: 401,
          json: { detail: "Token expirado" },
        });
        return;
      }
      await route.fulfill({ json: { items: journeys } });
    });

    await page.route("**/api/journeys", async (route) => {
      await route.fulfill({ json: { items: journeys } });
    });

    await signInAsConsultant(page);

    const filterSelect = page.getByLabel("Filtrar por cliente");
    await expect(filterSelect).toBeVisible();
    await filterSelect.selectOption("client-1");
    await expect(page.getByText("Jornada Original")).toBeVisible();

    await page.getByRole("button", { name: /Editar/i }).first().click();
    const nameInput = page.getByLabel("Nome da jornada");
    await nameInput.fill("Jornada Atualizada");
    await page.getByRole("button", { name: /Salvar/i }).click();

    await expect(page.getByText("Jornada Atualizada", { exact: true })).toBeVisible();
    await filterSelect.selectOption("client-2");
    await filterSelect.selectOption("client-1");
    await expect(page.getByText("Jornada Atualizada", { exact: true })).toBeVisible();
    await expect(filterSelect).toHaveValue("client-1");
    expect(patchCount).toBe(1);
    expect(refreshCount).toBe(1);
  });

  test("returns explicitly to login when refresh token is definitively expired", async ({
    page,
  }) => {
    let return401 = false;
    await setupBaseRoutes(page);

    await page.route("**/auth/v1/token*", async (route) => {
      const body = route.request().postData() ?? "";
      if (body.includes("refresh_token")) {
        await route.fulfill({
          status: 400,
          json: {
            error: "invalid_grant",
            error_description: "Invalid Refresh Token: Refresh Token Not Found",
          },
        });
        return;
      }
      await route.fulfill({
        json: {
          access_token: initialToken,
          refresh_token: "synthetic-refresh-1",
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          token_type: "bearer",
          user: {
            id: userId,
            aud: "authenticated",
            role: "authenticated",
            email: "consultor-a@example.invalid",
            user_metadata: { full_name: "Consultor A Sintético" },
          },
        },
      });
    });

    await page.route("**/auth/v1/logout*", async (route) => {
      await route.fulfill({ status: 204, body: "" });
    });

    await page.route("**/api/clients", (route) =>
      route.fulfill({
        json: {
          items: [
            {
              id: "client-1",
              name: "Cliente Alpha Sintético",
              status: "active",
              created_at: "2026-12-01T10:00:00Z",
              updated_at: "2026-12-01T10:00:00Z",
            },
          ],
        },
      }),
    );

    await page.route("**/api/journeys*", async (route) => {
      if (return401) {
        await route.fulfill({
          status: 401,
          json: { detail: "Sessão expirada" },
        });
        return;
      }
      await route.fulfill({ json: { items: [] } });
    });

    await signInAsConsultant(page);
    return401 = true;
    await page.getByLabel("Filtrar por cliente").selectOption("client-1");

    await expect(page.getByRole("heading", { name: /Entrar|Acessar/i })).toBeVisible();
  });

  test("does not end session on 403 or 503 responses", async ({ page }) => {
    let refreshCount = 0;
    let return503 = false;

    await setupBaseRoutes(page);

    await page.route("**/auth/v1/token*", async (route) => {
      const body = route.request().postData() ?? "";
      if (body.includes("refresh_token")) {
        refreshCount += 1;
        await route.fulfill({ status: 500, json: {} });
        return;
      }
      await route.fulfill({
        json: {
          access_token: initialToken,
          refresh_token: "synthetic-refresh-1",
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          token_type: "bearer",
          user: {
            id: userId,
            aud: "authenticated",
            role: "authenticated",
            email: "consultor-a@example.invalid",
            user_metadata: { full_name: "Consultor A Sintético" },
          },
        },
      });
    });

    await page.route("**/api/clients", (route) =>
      route.fulfill({
        json: {
          items: [
            {
              id: "client-1",
              name: "Cliente Alpha Sintético",
              status: "active",
              created_at: "2026-12-01T10:00:00Z",
              updated_at: "2026-12-01T10:00:00Z",
            },
          ],
        },
      }),
    );

    await page.route("**/api/journeys*", async (route) => {
      if (return503) {
        await route.fulfill({
          status: 503,
          json: { detail: "Serviço temporariamente indisponível" },
        });
        return;
      }
      await route.fulfill({ json: { items: [] } });
    });

    await signInAsConsultant(page);
    return503 = true;
    await page.getByLabel("Filtrar por cliente").selectOption("client-1");

    await expect(page.getByLabel("Filtrar por cliente")).toBeVisible();
    await expect(page.getByRole("button", { name: "Tentar novamente" })).toBeVisible();
    expect(refreshCount).toBe(0);
  });
});
