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
  await page.route("**/auth/v1/signup", (route) =>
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
});
