import { expect, test, type Page } from "@playwright/test";

type PlatformInvitationItem = {
  id: string;
  invited_email: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expires_at: string;
  created_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
};

async function setupAuthenticatedConsultantSession(
  page: Page,
  options: {
    canInviteConsultants: boolean;
    invitations?: PlatformInvitationItem[];
    revokeConflict409?: boolean;
  },
) {
  const invitations = [...(options.invitations ?? [])];
  const fakeSession = {
    access_token: "synthetic-access-token-41",
    refresh_token: "synthetic-refresh-token-41",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: {
      id: "00000000-0000-4000-8000-00000000f701",
      email: options.canInviteConsultants
        ? "emissor.e2e@vsm.invalid"
        : "consultor.comum.e2e@vsm.invalid",
      user_metadata: {
        display_name: options.canInviteConsultants
          ? "Emissor Sintético E2E"
          : "Consultor Sem Permissão E2E",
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
        can_invite_consultants: options.canInviteConsultants,
        setup_available: false,
      }),
    });
  });

  await page.route("**/api/clients", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [] }),
    });
  });

  await page.route("**/api/journeys**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [] }),
    });
  });

  let platformInvitationsGetCount = 0;

  await page.route("**/api/consultants*", async (route) => {
    const items = invitations.map((item) => ({
      entry_key: `invite:${item.id}`,
      entry_kind: "invited_person",
      identity_id: null,
      display_name: item.invited_email,
      email: item.invited_email,
      current_status: `invite_${item.status}`,
      latest_invitation_id: item.id,
      latest_invitation_expires_at: item.expires_at,
      authorized_invitation_count: 1,
      can_invite_consultants: null,
      can_deactivate_consultants: null,
    }));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        items,
        page: 1,
        page_size: 20,
        total: items.length,
        has_more: false,
        status_counts: {
          consultant_active: 0,
          consultant_deactivated: 0,
          invite_pending: items.filter((item) => item.current_status === "invite_pending").length,
          invite_expired: items.filter((item) => item.current_status === "invite_expired").length,
          invite_revoked: items.filter((item) => item.current_status === "invite_revoked").length,
        },
      }),
    });
  });

  await page.route("**/api/invitations/platform", async (route) => {
    const method = route.request().method();
    if (method === "GET") {
      platformInvitationsGetCount += 1;
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ detail: "not_found" }),
      });
      return;
    }

    if (!options.canInviteConsultants) {
      await route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({ detail: "inclusion_permission_required" }),
      });
      return;
    }

    if (method === "POST") {
      const body = route.request().postDataJSON() as {
        invited_email: string;
        expires_in_hours?: number;
      };
      const created: PlatformInvitationItem = {
        id: `00000000-0000-4000-8000-00000000f90${invitations.length + 1}`,
        invited_email: body.invited_email.trim().toLowerCase(),
        status: "pending",
        expires_at: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
        created_at: "2026-12-11T22:00:00+00:00",
        accepted_at: null,
        revoked_at: null,
      };
      invitations.unshift(created);
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          ...created,
          invitation_token: "synthetic-e2e-platform-invite-token-41",
        }),
      });
    }
  });

  await page.route("**/api/invitations/platform/*/revoke", async (route) => {
    const match = route.request().url().match(/\/api\/invitations\/platform\/([^/]+)\/revoke$/);
    const id = match?.[1];
    const target = invitations.find((item) => item.id === id);
    if (!target) {
      await route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ detail: "invitation_issuer_required" }) });
      return;
    }
    target.status = "revoked";
    target.revoked_at = "2026-12-11T22:15:00+00:00";
    if (options.revokeConflict409) {
      await route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ detail: "invitation_already_revoked" }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(target),
    });
  });

  return {
    getPlatformInvitationsGetCount: () => platformInvitationsGetCount,
  };
}

test.describe("T053 parcial - Convites individuais de plataforma (Entrega 4.1)", () => {
  test("emissor autorizado emite convite, exibe link único e revoga; consultor sem permissão não vê seção de convites", async ({
    page,
  }) => {
    const sessionMock = await setupAuthenticatedConsultantSession(page, {
      canInviteConsultants: true,
    });
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /área da consultoria/i })).toBeVisible();
    expect(sessionMock.getPlatformInvitationsGetCount()).toBe(0);

    await page.getByRole("link", { name: /^consultores$/i }).click();
    await expect(page).toHaveURL(/\/consultores$/);

    await page.getByRole("button", { name: /convidar consultor/i }).click();
    await page.getByLabel(/e-mail do consultor convidado/i).fill("novo.e2e@vsm.invalid");
    await page.getByRole("button", { name: /emitir convite/i }).click();

    await expect(page.getByText("novo.e2e@vsm.invalid").first()).toBeVisible();
    await expect(
      page.locator('input[readonly][value*="?invite=synthetic-e2e-platform-invite-token-41"]'),
    ).toBeVisible();

    await page.getByRole("button", { name: /revogar convite/i }).click();
    await expect(page.locator('[data-vsm-invitation-status="revoked"]')).toContainText(/revogado/i);
    expect(sessionMock.getPlatformInvitationsGetCount()).toBe(0);

    // Consultor sem permissão adicional não vê a seção de emissão de convites
    const restrictedMock = await setupAuthenticatedConsultantSession(page, {
      canInviteConsultants: false,
    });
    await page.goto("/");
    await expect(
      page.getByText(/sua conta não tem permissão para incluir consultores/i),
    ).toBeVisible();
    await page.getByRole("link", { name: /^consultores$/i }).click();
    await expect(page).toHaveURL(/\/consultores$/);
    await expect(page.getByRole("button", { name: /convidar consultor/i })).toHaveCount(0);
    expect(restrictedMock.getPlatformInvitationsGetCount()).toBe(0);
  });

  test("mantém cadastro espontâneo bloqueado sem convite e permite ingresso exclusivo por convite válido sem herdar clientes, jornadas ou permissão adicional", async ({
    page,
  }) => {
    let accepted = false;
    const recipientSession = {
      access_token: "synthetic-recipient-token-41",
      refresh_token: "synthetic-recipient-refresh-41",
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      token_type: "bearer",
      user: {
        id: "00000000-0000-4000-8000-00000000f702",
        email: "convidado.e2e@vsm.invalid",
        user_metadata: { display_name: "Novo Consultor Convidado" },
      },
    };

    await page.route("**/api/consultant/setup-status", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ available: false }),
      });
    });

    await page.route("**/api/invitations/platform/preview", async (route) => {
      const body = route.request().postDataJSON() as { token: string };
      if (body.token === "synthetic-valid-e2e-token-41") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            valid: true,
            status: "pending",
            invited_email_hint: "c***@vsm.invalid",
            expires_at: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          valid: false,
          status: "revoked",
          invited_email_hint: null,
          expires_at: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
        }),
      });
    });

    await page.route("**/auth/v1/signup*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(recipientSession),
      });
    });

    await page.route("**/auth/v1/user", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(recipientSession.user),
      });
    });

    await page.route("**/api/invitations/platform/accept", async (route) => {
      accepted = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "accepted",
          invitation_id: "00000000-0000-4000-8000-00000000f901",
          is_consultant: true,
          can_invite_consultants: false,
        }),
      });
    });

    await page.route("**/api/session", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          identity: {
            id: "00000000-0000-4000-8000-00000000f802",
            email: recipientSession.user.email,
            display_name: "Novo Consultor Convidado",
            locale: "pt-BR",
          },
          is_consultant: accepted,
          can_invite_consultants: false,
          setup_available: false,
        }),
      });
    });

    await page.route("**/api/clients", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [] }),
      });
    });

    await page.route("**/api/journeys**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [] }),
      });
    });

    // 1. Sem convite: cadastro espontâneo permanece bloqueado (FR-008)
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /^entrar$/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /criar conta/i })).toHaveCount(0);

    // 2. Com convite revogado: exibe erro e bloqueia cadastro espontâneo (FR-031B)
    await page.goto("/?invite=synthetic-revoked-e2e-token-41");
    await expect(page.getByRole("alert")).toContainText(/convite foi revogado/i);
    await expect(page.getByRole("button", { name: /criar conta/i })).toHaveCount(0);

    // 3. Com convite válido: permite criar conta, aceita automaticamente e entra na Área da Consultoria sem heranças
    await page.goto("/?invite=synthetic-valid-e2e-token-41");
    await expect(page.getByText(/c\*\*\*@vsm\.invalid/i)).toBeVisible();

    await page.getByLabel(/^nome$/i).fill("Novo Consultor Convidado");
    await page.getByLabel(/e-mail/i).fill("convidado.e2e@vsm.invalid");
    await page.getByLabel(/senha/i).fill("SenhaSintetica41!");
    await page.getByRole("button", { name: /criar conta e aceitar convite/i }).click();

    await expect(page.getByRole("heading", { name: /área da consultoria/i })).toBeVisible();
    expect(page.url()).not.toContain("invite=");
    await expect(
      page.getByText(/sua conta não tem permissão para incluir consultores/i),
    ).toBeVisible();

    await page.getByRole("link", { name: /^jornadas$/i }).click();
    await expect(page).toHaveURL(/\/jornadas$/);
    await expect(page.getByText(/nenhuma jornada autorizada cadastrada ainda/i)).toBeVisible();

    await page.getByRole("link", { name: /^clientes$/i }).click();
    await expect(page).toHaveURL(/\/clientes$/);
    await expect(page.getByText(/nenhum cliente autorizado cadastrado ainda/i)).toBeVisible();
  });

  test("T167 / F04 e F05: bloqueia aceite com e-mail incorreto sem processamento indefinido e conclui aceite correto sem mensagens contraditórias", async ({
    page,
  }) => {
    let accepted = false;
    let delaySecondSession = false;

    const wrongSession = {
      access_token: "synthetic-wrong-token-f04",
      refresh_token: "synthetic-wrong-refresh-f04",
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      token_type: "bearer",
      user: {
        id: "00000000-0000-4000-8000-00000000f744",
        email: "errado.e2e@vsm.invalid",
        user_metadata: { display_name: "Conta Errada E2E" },
      },
    };
    const rightSession = {
      access_token: "synthetic-right-token-f05",
      refresh_token: "synthetic-right-refresh-f05",
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      token_type: "bearer",
      user: {
        id: "00000000-0000-4000-8000-00000000f745",
        email: "correto.e2e@vsm.invalid",
        user_metadata: { display_name: "Consultor Correto E2E" },
      },
    };

    await page.route("**/api/consultant/setup-status", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ available: false }),
      });
    });

    await page.route("**/api/invitations/platform/preview", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          valid: true,
          status: "pending",
          invited_email_hint: "c***@vsm.invalid",
          expires_at: "2026-12-16T22:00:00+00:00",
        }),
      });
    });

    await page.route("**/auth/v1/signup*", async (route) => {
      const body = route.request().postDataJSON() as { email?: string };
      const chosen =
        body.email === rightSession.user.email ? rightSession : wrongSession;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(chosen),
      });
    });

    await page.route("**/auth/v1/logout**", async (route) => {
      await route.fulfill({ status: 204, body: "" });
    });

    await page.route("**/auth/v1/user", async (route) => {
      const auth = route.request().headers()["authorization"] ?? "";
      const chosen = auth.includes(rightSession.access_token)
        ? rightSession.user
        : wrongSession.user;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(chosen),
      });
    });

    await page.route("**/api/invitations/platform/accept", async (route) => {
      const auth = route.request().headers()["authorization"] ?? "";
      if (auth.includes(wrongSession.access_token)) {
        await route.fulfill({
          status: 403,
          contentType: "application/json",
          body: JSON.stringify({ detail: "invitation_recipient_mismatch" }),
        });
        return;
      }
      accepted = true;
      delaySecondSession = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "accepted",
          invitation_id: "00000000-0000-4000-8000-00000000f945",
          is_consultant: true,
          can_invite_consultants: false,
        }),
      });
    });

    await page.route("**/api/session", async (route) => {
      const auth = route.request().headers()["authorization"] ?? "";
      if (auth.includes(wrongSession.access_token)) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            identity: {
              id: "00000000-0000-4000-8000-00000000f844",
              email: wrongSession.user.email,
              display_name: "Conta Errada E2E",
              locale: "pt-BR",
            },
            is_consultant: false,
            can_invite_consultants: false,
            setup_available: false,
          }),
        });
        return;
      }
      if (delaySecondSession && accepted) {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          identity: {
            id: "00000000-0000-4000-8000-00000000f845",
            email: rightSession.user.email,
            display_name: "Consultor Correto E2E",
            locale: "pt-BR",
          },
          is_consultant: accepted,
          can_invite_consultants: false,
          setup_available: false,
        }),
      });
    });

    await page.route("**/api/clients", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) });
    });
    await page.route("**/api/journeys**", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) });
    });

    // F04: e-mail incorreto (e recarregamento sob StrictMode) não trava em "Concluindo aceite do convite..."
    await page.goto("/?invite=synthetic-f04-f05-token-abcdef");
    await page.getByLabel(/^nome$/i).fill("Conta Errada E2E");
    await page.getByLabel(/e-mail/i).fill(wrongSession.user.email);
    await page.getByLabel(/senha/i).fill("SenhaSintetica41!");
    await page.getByRole("button", { name: /criar conta e aceitar convite/i }).click();

    await expect(page.getByText(/este convite pertence a outro e-mail/i)).toBeVisible();
    await expect(page.getByText(/concluindo aceite do convite/i)).toHaveCount(0);
    await expect(page.getByText(/configuração inicial concluída/i)).toHaveCount(0);

    // Recarrega a página ainda autenticado com e-mail errado -> StrictMode não pode travar
    await page.reload();
    await expect(page.getByText(/este convite pertence a outro e-mail/i)).toBeVisible();
    await expect(page.getByText(/concluindo aceite do convite/i)).toHaveCount(0);

    // Encerra sessão e aceita com e-mail correto (F05): sem mensagens contraditórias
    await page.getByRole("button", { name: /encerrar sessão/i }).click();
    await page.getByLabel(/^nome$/i).fill("Consultor Correto E2E");
    await page.getByLabel(/e-mail/i).fill(rightSession.user.email);
    await page.getByLabel(/senha/i).fill("SenhaSintetica41!");
    await page.getByRole("button", { name: /criar conta e aceitar convite/i }).click();

    await expect(page.getByRole("heading", { name: /área da consultoria/i })).toBeVisible();
    await expect(page.getByText(/convite aceito com sucesso/i)).toBeVisible();
    await expect(page.getByText(/configuração inicial concluída/i)).toHaveCount(0);
    await expect(page.getByText(/este convite pertence a outro e-mail/i)).toHaveCount(0);
  });

  test("T167 / F06: oculta painel de link e marca convite como Expirado quando expira com a página aberta (relógio controlado)", async ({
    page,
  }) => {
    const startMs = Date.parse("2026-12-12T12:00:00.000Z");
    await page.clock.install({ time: startMs });

    const expiresAtIso = new Date(startMs + 24 * 60 * 60 * 1000).toISOString();
    let currentClockMs = startMs;
    const invitations: PlatformInvitationItem[] = [];

    const fakeSession = {
      access_token: "synthetic-access-token-f06",
      refresh_token: "synthetic-refresh-token-f06",
      expires_in: 360000,
      expires_at: Math.floor(startMs / 1000) + 360000,
      token_type: "bearer",
      user: {
        id: "00000000-0000-4000-8000-00000000f706",
        email: "emissor.f06@vsm.invalid",
        user_metadata: { display_name: "Emissor F06 E2E" },
      },
    };

    await page.addInitScript((session) => {
      window.localStorage.clear();
      window.localStorage.setItem("sb-127-auth-token", JSON.stringify(session));
    }, fakeSession);

    await page.route("**/api/consultant/setup-status", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ available: false }) });
    });
    await page.route("**/api/session", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          identity: {
            id: "00000000-0000-4000-8000-00000000f806",
            email: fakeSession.user.email,
            display_name: "Emissor F06 E2E",
            locale: "pt-BR",
          },
          is_consultant: true,
          can_invite_consultants: true,
          setup_available: false,
        }),
      });
    });
    await page.route("**/api/clients", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) });
    });
    await page.route("**/api/journeys**", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) });
    });
    let platformInvitationsGetCount = 0;
    await page.route("**/api/consultants*", async (route) => {
      const mapped = invitations.map((item) =>
        item.status === "pending" && currentClockMs >= Date.parse(item.expires_at)
          ? { ...item, status: "expired" as const }
          : item,
      );
      const items = mapped.map((item) => ({
        entry_key: `invite:${item.id}`,
        entry_kind: "invited_person",
        identity_id: null,
        display_name: item.invited_email,
        email: item.invited_email,
        current_status: `invite_${item.status}`,
        latest_invitation_id: item.id,
        latest_invitation_expires_at: item.expires_at,
        authorized_invitation_count: 1,
        can_invite_consultants: null,
        can_deactivate_consultants: null,
      }));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items,
          page: 1,
          page_size: 20,
          total: items.length,
          has_more: false,
          status_counts: {
            consultant_active: 0,
            consultant_deactivated: 0,
            invite_pending: items.filter((item) => item.current_status === "invite_pending").length,
            invite_expired: items.filter((item) => item.current_status === "invite_expired").length,
            invite_revoked: items.filter((item) => item.current_status === "invite_revoked").length,
          },
        }),
      });
    });
    await page.route("**/api/invitations/platform", async (route) => {
      if (route.request().method() === "GET") {
        platformInvitationsGetCount += 1;
        await route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({ detail: "not_found" }),
        });
        return;
      }
      const body = route.request().postDataJSON() as { invited_email: string };
      const created: PlatformInvitationItem = {
        id: "00000000-0000-4000-8000-00000000f966",
        invited_email: body.invited_email.trim().toLowerCase(),
        status: "pending",
        expires_at: expiresAtIso,
        created_at: new Date(startMs).toISOString(),
        accepted_at: null,
        revoked_at: null,
      };
      invitations.unshift(created);
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          ...created,
          invitation_token: "synthetic-e2e-token-f06-expiring",
        }),
      });
    });

    await page.goto("/");
    expect(platformInvitationsGetCount).toBe(0);
    await page.getByRole("link", { name: /^consultores$/i }).click();
    await expect(page).toHaveURL(/\/consultores$/);
    await page.getByRole("button", { name: /convidar consultor/i }).click();
    await page.getByLabel(/e-mail do consultor convidado/i).fill("expira.e2e@vsm.invalid");
    await page.getByLabel(/validade do convite/i).selectOption("24");
    await page.getByRole("button", { name: /emitir convite/i }).click();

    const linkField = page.locator('input[readonly][value*="?invite=synthetic-e2e-token-f06-expiring"]');
    await expect(linkField).toBeVisible();
    await expect(page.getByRole("button", { name: /copiar link/i })).toBeVisible();

    // Avança o relógio do navegador além de 24h com a página aberta
    currentClockMs = startMs + 24 * 60 * 60 * 1000 + 1_000;
    await page.clock.fastForward(24 * 60 * 60 * 1000 + 1_000);

    await expect(linkField).toHaveCount(0);
    await expect(page.getByRole("button", { name: /copiar link/i })).toHaveCount(0);
    await expect(page.locator('[data-vsm-invitation-status="expired"]')).toContainText(/expirado/i);
  });

  test("T154: revogação com conflito 409 invitation_already_revoked remove link efêmero, exibe feedback traduzido e recarrega diretório como revogado", async ({
    page,
  }) => {
    await setupAuthenticatedConsultantSession(page, {
      canInviteConsultants: true,
      revokeConflict409: true,
    });
    await page.goto("/");

    await page.getByRole("link", { name: /^consultores$/i }).click();
    await expect(page).toHaveURL(/\/consultores$/);

    await page.getByRole("button", { name: /convidar consultor/i }).click();
    await page.getByLabel(/e-mail do consultor convidado/i).fill("novo.e2e@vsm.invalid");
    await page.getByRole("button", { name: /emitir convite/i }).click();

    const linkField = page.locator(
      'input[readonly][value*="?invite=synthetic-e2e-platform-invite-token-41"]',
    );
    await expect(linkField).toBeVisible();

    await page.getByRole("button", { name: /revogar convite/i }).click();

    await expect(linkField).toHaveCount(0);
    await expect(
      page.getByText(/o convite para novo\.e2e@vsm\.invalid já foi revogado anteriormente/i),
    ).toBeVisible();
    await expect(page.locator('[data-vsm-invitation-status="revoked"]')).toContainText(/revogado/i);
  });
});
