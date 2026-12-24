import { expect, test } from "@playwright/test";

test("landing page opens the dashboard shell", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /practice the skills/i })).toBeVisible();
  await page.getByRole("link", { name: "Open dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("link", { name: /learn/i })).toBeVisible();
});

test("unavailable sections are labeled", async ({ page }) => {
  await page.goto("/learn");
  await expect(page.getByText("Not yet available")).toBeVisible();
});
