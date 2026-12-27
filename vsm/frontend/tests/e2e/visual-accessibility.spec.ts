import { expect, test, type Page } from "@playwright/test";

const userId = "00000000-0000-4000-8000-000000000101";
const accessToken = "synthetic-access-token";

async function mockAuthAndSession(
  page: Page,
  options: {
    setupAvailable: boolean;
    isConsultant?: boolean;
    canInviteConsultants?: boolean;
    initialSetupStatus?: number;
  },
) {
  await page.route("**/api/consultant/setup-status", (route) =>
    route.fulfill({ json: { available: options.setupAvailable } }),
  );
  await page.route("**/api/session", (route) =>
    route.fulfill({
      json: {
        identity: {
          display_name: "Consultor sintético",
          email: "consultor@example.invalid",
        },
        is_consultant: options.isConsultant ?? false,
        can_invite_consultants: options.canInviteConsultants ?? false,
        setup_available: options.setupAvailable,
      },
    }),
  );
  await page.route("**/api/consultant/initial", (route) =>
    route.fulfill({
      status: options.initialSetupStatus ?? 403,
      json: { detail: "invalid_bootstrap_code" },
    }),
  );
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
          email: "consultor@example.invalid",
          app_metadata: { provider: "email", providers: ["email"] },
          user_metadata: { display_name: "Consultor sintético" },
        },
      },
    }),
  );
}

test.describe("T134 - Acessibilidade, identidade visual e responsividade", () => {
  test("expõe Design Tokens institucionais e aplica variante azul acessível no botão primário", async ({
    page,
  }) => {
    await mockAuthAndSession(page, { setupAvailable: true });
    await page.goto("/");

    const governanceToken = await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--vsm-brand-governance")
        .trim()
        .toUpperCase(),
    );
    expect(governanceToken).toBe("#3997F0");

    const primaryButton = page.getByRole("button", { name: /criar conta/i });
    await expect(primaryButton).toBeVisible();
    const bgColor = await primaryButton.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(bgColor).toBe("rgb(18, 105, 188)");
  });

  test("permite navegação integral por teclado com foco visível nos controles do formulário", async ({
    page,
  }) => {
    await mockAuthAndSession(page, { setupAvailable: true });
    await page.goto("/");

    await page.getByLabel(/nome/i).waitFor({ state: "visible" });
    await page.keyboard.press("Tab");

    const visitedLabels: string[] = [];
    for (let step = 0; step < 5; step += 1) {
      const focusInfo = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return null;
        const style = getComputedStyle(el);
        return {
          tag: el.tagName,
          matchesFocusVisible: el.matches(":focus-visible"),
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          boxShadow: style.boxShadow,
          text:
            el.getAttribute("aria-label") ||
            (el instanceof HTMLInputElement ? el.labels?.[0]?.textContent?.trim() : "") ||
            el.closest("label")?.textContent?.trim() ||
            el.textContent?.trim() ||
            "",
        };
      });

      expect(focusInfo).not.toBeNull();
      expect(focusInfo!.matchesFocusVisible).toBe(true);
      const hasVisibleFocusIndicator =
        (focusInfo!.outlineStyle !== "none" && focusInfo!.outlineWidth !== "0px") ||
        (focusInfo!.boxShadow !== "none" && focusInfo!.boxShadow !== "");
      expect(hasVisibleFocusIndicator).toBe(true);
      visitedLabels.push(focusInfo!.text);

      await page.keyboard.press("Tab");
    }

    expect(visitedLabels.some((label) => /nome/i.test(label))).toBe(true);
    expect(visitedLabels.some((label) => /e-mail/i.test(label))).toBe(true);
    expect(visitedLabels.some((label) => /senha/i.test(label))).toBe(true);
    expect(visitedLabels.some((label) => /criar conta/i.test(label))).toBe(true);
  });

  test("comunica estados funcionais e permissões com ícone, texto e papel semântico sem depender apenas de cor", async ({
    page,
  }) => {
    await mockAuthAndSession(page, {
      setupAvailable: true,
      isConsultant: false,
      initialSetupStatus: 403,
    });
    await page.goto("/");

    await page.getByLabel(/nome/i).fill("Consultor sintético");
    await page.getByLabel(/e-mail/i).fill("consultor@example.invalid");
    await page.getByLabel(/senha/i).fill("Synthetic-password-42");
    await page.getByRole("button", { name: /criar conta/i }).click();

    await expect(page.getByLabel(/código de configuração/i)).toBeVisible();
    await page.getByLabel(/código de configuração/i).fill("codigo-invalido");
    await page.getByRole("button", { name: /configurar consultoria/i }).click();

    const alertBanner = page.getByRole("alert");
    await expect(alertBanner).toBeVisible();
    await expect(alertBanner).toContainText(/código de configuração inválido/i);
    await expect(alertBanner.locator("svg")).toHaveCount(1);
    const alertBg = await alertBanner.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(alertBg).toBe("rgb(254, 242, 242)");
  });

  test("mantém layout responsivo sem overflow horizontal em desktop e mobile", async ({ page }) => {
    await mockAuthAndSession(page, {
      setupAvailable: false,
      isConsultant: true,
      canInviteConsultants: true,
    });

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(page.getByRole("heading", { name: /consultoria vsm/i })).toBeVisible();

      const authOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(authOverflow, `Overflow horizontal em ${viewport.width}x${viewport.height}`).toBe(
        false,
      );
    }

    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByLabel(/e-mail/i).fill("consultor@example.invalid");
    await page.getByLabel(/senha/i).fill("Synthetic-password-42");
    await page.getByRole("button", { name: /entrar/i }).click();

    await expect(page.getByRole("heading", { name: /área da consultoria/i })).toBeVisible();
    const badge = page.locator('[data-vsm-badge="permission"]');
    await expect(badge).toBeVisible();
    await expect(badge.locator("svg")).toHaveCount(1);

    const areaOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(areaOverflow).toBe(false);
  });

  test("T152 / F01: elimina rolagem horizontal em 360 px na Área da Consultoria com conteúdos longos sem mascarar com overflow-x-hidden", async ({
    page,
  }) => {
    const longConsultantEmail =
      "consultor.inicial.nome.muito.extenso.f01@organizacao-exemplo-longa.vsm.invalid";
    const longInvitedEmail =
      "convidado.sintetico.sem.espacos.muito.extenso.f01@organizacao-exemplo-longa.vsm.invalid";
    const longClientId = "00000000-0000-4000-8000-00000000c901";
    const longClientName =
      "Cliente Sintético Jacarandá VSM-7F2B232A IdentificadorSemEspacosMuitoExtensoParaValidarQuebraDeLinhaEm360px";
    const longJourneyId = "00000000-0000-4000-8000-00000000d901";
    const longInviteToken =
      "synthetic-one-time-token-f01-0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

    await mockAuthAndSession(page, {
      setupAvailable: false,
      isConsultant: true,
      canInviteConsultants: true,
    });
    await page.route("**/api/session", (route) =>
      route.fulfill({
        json: {
          identity: {
            display_name: longConsultantEmail,
            email: longConsultantEmail,
          },
          is_consultant: true,
          can_invite_consultants: true,
          setup_available: false,
        },
      }),
    );
    const futureExpiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    const consultants = [
      {
        entry_key: "invite:00000000-0000-4000-8000-00000000f901",
        entry_kind: "invited_person",
        identity_id: null,
        display_name: "convidado.existente.muito.extenso.f01@organizacao-exemplo-longa.vsm.invalid",
        email: "convidado.existente.muito.extenso.f01@organizacao-exemplo-longa.vsm.invalid",
        current_status: "invite_pending",
        latest_invitation_id: "00000000-0000-4000-8000-00000000f901",
        latest_invitation_expires_at: futureExpiresAt,
        authorized_invitation_count: 1,
        can_invite_consultants: null,
        can_deactivate_consultants: null,
      },
    ];
    await page.route("**/api/consultants*", (route) =>
      route.fulfill({
        json: {
          items: consultants,
          page: 1,
          page_size: 20,
          total: consultants.length,
          has_more: false,
          status_counts: {
            consultant_active: 0,
            consultant_deactivated: 0,
            invite_pending: consultants.length,
            invite_expired: 0,
            invite_revoked: 0,
          },
        },
      }),
    );
    await page.route("**/api/invitations/platform", (route) => {
      if (route.request().method() === "POST") {
        const created = {
          id: "00000000-0000-4000-8000-00000000f902",
          invited_email: longInvitedEmail,
          status: "pending",
          expires_at: futureExpiresAt,
          created_at: "2026-12-12T10:00:00+00:00",
          accepted_at: null,
          revoked_at: null,
          invitation_token: longInviteToken,
        };
        consultants.unshift({
          entry_key: `invite:${created.id}`,
          entry_kind: "invited_person",
          identity_id: null,
          display_name: created.invited_email,
          email: created.invited_email,
          current_status: "invite_pending",
          latest_invitation_id: created.id,
          latest_invitation_expires_at: created.expires_at,
          authorized_invitation_count: 1,
          can_invite_consultants: null,
          can_deactivate_consultants: null,
        });
        return route.fulfill({
          status: 201,
          json: created,
        });
      }
      return route.fulfill({
        status: 404,
        json: { detail: "not_found" },
      });
    });
    await page.route("**/api/clients", (route) =>
      route.fulfill({
        json: {
          items: [
            {
              id: longClientId,
              name: longClientName,
              status: "active",
              created_at: "2026-12-12T08:00:00+00:00",
              updated_at: "2026-12-12T08:00:00+00:00",
            },
          ],
        },
      }),
    );
    await page.route("**/api/journeys*", (route) =>
      route.fulfill({
        json: {
          items: [
            {
              id: longJourneyId,
              client_id: longClientId,
              client_name: longClientName,
              name: "Jornada Sintética ComIdentificadorMuitoExtensoSemEspacosParaValidarLayoutEm360px",
              description:
                "Descrição longa com referência contínua https://exemplo.vsm.invalid/fluxo/identificador-continuo-muito-extenso-para-quebra-em-360px",
              status: "active",
              created_at: "2026-12-12T08:30:00+00:00",
              updated_at: "2026-12-12T08:30:00+00:00",
            },
          ],
        },
      }),
    );

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    await page.getByLabel(/e-mail/i).fill(longConsultantEmail);
    await page.getByLabel(/senha/i).fill("Synthetic-password-42");
    await page.getByRole("button", { name: /entrar/i }).click();

    const assertNoHorizontalOverflow360 = async () => {
      const layoutAudit = await page.evaluate(() => {
        const htmlStyle = getComputedStyle(document.documentElement);
        const bodyStyle = getComputedStyle(document.body);
        const main = document.querySelector("main");
        const section = document.querySelector("section");
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          htmlOverflowX: htmlStyle.overflowX,
          bodyOverflowX: bodyStyle.overflowX,
          mainOverflowX: main ? getComputedStyle(main).overflowX : "",
          sectionOverflowX: section ? getComputedStyle(section).overflowX : "",
        };
      });

      expect(
        layoutAudit.scrollWidth,
        `Overflow horizontal detectado em 360 px: scrollWidth=${layoutAudit.scrollWidth}, innerWidth=${layoutAudit.innerWidth}`,
      ).toBeLessThanOrEqual(layoutAudit.innerWidth);
      expect(["hidden", "clip"]).not.toContain(layoutAudit.htmlOverflowX);
      expect(["hidden", "clip"]).not.toContain(layoutAudit.bodyOverflowX);
      expect(["hidden", "clip"]).not.toContain(layoutAudit.mainOverflowX);
      expect(["hidden", "clip"]).not.toContain(layoutAudit.sectionOverflowX);
    };

    await expect(page.getByRole("heading", { name: /área da consultoria/i })).toBeVisible();
    await page.getByRole("link", { name: /^clientes$/i }).click();
    await expect(page).toHaveURL(/\/clientes$/);
    await expect(
      page.locator('[data-vsm-client-list="authorized"]').getByText(longClientName),
    ).toBeVisible();
    await assertNoHorizontalOverflow360();

    await page.getByRole("link", { name: /^jornadas$/i }).click();
    await expect(page).toHaveURL(/\/jornadas$/);
    await expect(
      page
        .locator('[data-vsm-journey-list="authorized"]')
        .getByText("Jornada Sintética ComIdentificadorMuitoExtensoSemEspacosParaValidarLayoutEm360px"),
    ).toBeVisible();
    await assertNoHorizontalOverflow360();

    await page.getByRole("link", { name: /^consultores$/i }).click();
    await expect(page).toHaveURL(/\/consultores$/);

    // Emite um convite longo para exibir também o painel de link único e o banner de feedback em 360 px
    await page.getByRole("button", { name: /convidar consultor/i }).click();
    await page.getByLabel(/e-mail do consultor convidado/i).fill(longInvitedEmail);
    await page.getByRole("button", { name: /emitir convite/i }).click();
    await expect(page.getByLabel(/link do convite individual/i)).toHaveValue(
      new RegExp(`\\?invite=${longInviteToken}`),
    );
    await assertNoHorizontalOverflow360();

    // Garante preservação da usabilidade em desktop após os ajustes estruturais
    await page.setViewportSize({ width: 1280, height: 800 });
    const desktopAudit = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(desktopAudit.scrollWidth).toBeLessThanOrEqual(desktopAudit.innerWidth);
  });
});
