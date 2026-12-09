import { test, expect } from "@playwright/test";

test("exibe o ambiente local em português brasileiro", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading")).toContainText("Fundação Colaborativa VSM");
});
