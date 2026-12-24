import { expect, test } from "@playwright/test";

test("landing page offers account access", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /practice the skills/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create account" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});

test("unauthenticated visitors are sent to sign in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("incomplete users stay in onboarding instead of opening later features", async ({ page }) => {
  const email = `e2e-learn-${Date.now()}@example.com`;
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("Learn Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password1");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: /welcome/i })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Native language")).toBeVisible();
  await page.goto("/learn");
  await expect(page).toHaveURL(/\/onboarding/);
});
