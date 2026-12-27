import { expect, test, type Page } from "@playwright/test";

async function setupConsultancySession(page: Page) {
  const requestedPaths: string[] = [];

  const fakeSession = {
    access_token: "synthetic-access-token-41b",
    refresh_token: "synthetic-refresh-token-41b",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: {
      id: "00000000-0000-4000-8000-00000000f701",
      email: "emissor.e2e@vsm.invalid",
      user_metadata: {
        display_name: "Emissor Sintético E2E",
      },
    },
  };

  await page.addInitScript((session) => {
    window.localStorage.clear();
    window.localStorage.setItem("sb-127-auth-token", JSON.stringify(session));
  }, fakeSession);

  await page.route("**/auth/v1/user", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(fakeSession.user),
    });
  });

  await page.route("**/api/consultant/setup-status", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ available: false }),
    });
  });

  await page.route("**/api/session", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        identity: {
          id: "00000000-0000-4000-8000-00000000f801",
          email: fakeSession.user.email,
          display_name: fakeSession.user.user_metadata.display_name,
          locale: "pt-BR",
        },
        is_consultant: true,
        can_invite_consultants: true,
        setup_available: false,
      }),
    });
  });

  await page.route("**/api/clients*", async (route) => {
    requestedPaths.push("/api/clients");
    await route.fulfill({ status: 200, json: { items: [] } });
  });

  await page.route("**/api/journeys*", async (route) => {
    requestedPaths.push("/api/journeys");
    await route.fulfill({ status: 200, json: { items: [] } });
  });

  await page.route("**/api/consultants/invite:*", async (route) => {
    requestedPaths.push("/api/consultants/detail");
    await route.fulfill({
      status: 200,
      json: {
        summary: {
          entry_key: "invite:00000000-0000-4000-8000-00000000b201",
          entry_kind: "invited_person",
          identity_id: null,
          display_name: "convidada@vsm.invalid",
          email: "convidada@vsm.invalid",
          current_status: "invite_pending",
          latest_invitation_id: "00000000-0000-4000-8000-00000000b201",
          latest_invitation_expires_at: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
          authorized_invitation_count: 1,
          can_invite_consultants: null,
          can_deactivate_consultants: null,
        },
        invitation_history: [
          {
            id: "00000000-0000-4000-8000-00000000b201",
            invited_email: "convidada@vsm.invalid",
            status: "pending",
            expires_at: "2026-12-20T12:00:00+00:00",
            created_at: "2026-12-14T10:00:00+00:00",
            accepted_at: null,
            revoked_at: null,
          },
        ],
        lifecycle_history: null,
        permission_history: null,
      },
    });
  });

  await page.route("**/api/consultants**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== "/api/consultants") {
      await route.fallback();
      return;
    }
    requestedPaths.push(`/api/consultants${url.search}`);
    const pageNum = Number(url.searchParams.get("page") ?? "1");
    const status = url.searchParams.get("status");

    const allItems = [
      {
        entry_key: "consultant:00000000-0000-4000-8000-00000000a101",
        entry_kind: "consultant",
        identity_id: "00000000-0000-4000-8000-00000000a101",
        display_name: "Consultor Ativo Sintético",
        email: null,
        current_status: "consultant_active",
        latest_invitation_id: null,
        latest_invitation_expires_at: null,
        authorized_invitation_count: null,
        can_invite_consultants: true,
        can_deactivate_consultants: false,
      },
      {
        entry_key: "invite:00000000-0000-4000-8000-00000000b201",
        entry_kind: "invited_person",
        identity_id: null,
        display_name: "convidada@vsm.invalid",
        email: "convidada@vsm.invalid",
        current_status: "invite_pending",
        latest_invitation_id: "00000000-0000-4000-8000-00000000b201",
        latest_invitation_expires_at: "2026-12-20T12:00:00+00:00",
        authorized_invitation_count: 1,
        can_invite_consultants: null,
        can_deactivate_consultants: null,
      },
    ];

    const filtered = status
      ? allItems.filter((item) => item.current_status === status)
      : allItems;

    await route.fulfill({
      status: 200,
      json: {
        items: filtered,
        page: pageNum,
        page_size: 20,
        total: 25,
        has_more: pageNum === 1,
        status_counts: {
          consultant_active: 10,
          consultant_deactivated: 0,
          invite_pending: 15,
          invite_revoked: 0,
          invite_expired: 0,
        },
      },
    });
  });

  return { requestedPaths };
}

test.describe("Navegação e Diretório Consultores (T154 RED)", () => {
  test("carrega /consultores sob demanda, persiste filtro em F5, pagina, abre detalhe com histórico e mantém 360px sem overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const { requestedPaths } = await setupConsultancySession(page);

    await page.goto("/consultores");

    await expect(page.getByText("Consultor Ativo Sintético")).toBeVisible();
    await expect(page.getByText("convidada@vsm.invalid")).toBeVisible();

    expect(requestedPaths).not.toContain("/api/clients");
    expect(requestedPaths).not.toContain("/api/journeys");

    await page.getByRole("button", { name: /pendente/i }).click();
    await expect(page).toHaveURL(/status=invite_pending/);
    await page.reload();
    await expect(page).toHaveURL(/status=invite_pending/);
    await expect(page.getByText("convidada@vsm.invalid")).toBeVisible();

    await page.getByRole("button", { name: /próxima/i }).click();
    await expect(page).toHaveURL(/page=2/);

    await page.getByText("convidada@vsm.invalid").click();
    await expect.poll(() => requestedPaths).toContain("/api/consultants/detail");
    await expect(page.getByText(/histórico de convites/i)).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });

  test("preserva status e page na URL ao reabrir /consultores via link e usar Voltar/Avançar entre áreas", async ({
    page,
  }) => {
    await setupConsultancySession(page);

    await page.goto("/consultores?status=invite_pending&page=2");
    await expect(page).toHaveURL(/\/consultores\?status=invite_pending&page=2/);

    await page.getByRole("link", { name: /^clientes$/i }).click();
    await expect(page).toHaveURL(/\/clientes$/);

    await page.getByRole("link", { name: /^consultores$/i }).click();
    await expect(page).toHaveURL(/\/consultores\?status=invite_pending&page=2/);

    await page.goBack();
    await expect(page).toHaveURL(/\/clientes$/);

    await page.goForward();
    await expect(page).toHaveURL(/\/consultores\?status=invite_pending&page=2/);
  });
});
