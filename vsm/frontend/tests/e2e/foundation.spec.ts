import { test, expect } from "@playwright/test";

test("exibe a área inicial em português brasileiro", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Consultoria VSM" }),
  ).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeVisible();
});
