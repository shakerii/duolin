import { expect, test } from "@playwright/test";

test("sign-up reaches onboarding and incomplete users cannot skip it", async ({ page }) => {
  const email = `e2e-onboarding-${Date.now()}@example.com`;

  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("Onboarding Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password1");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/onboarding/);
  await expect(page.getByRole("heading", { name: /welcome, onboarding tester/i })).toBeVisible();

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/onboarding/);

  await page.getByRole("button", { name: "Continue to dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: /practice the skills/i })).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("protected tRPC procedures reject anonymous callers", async ({ request }) => {
  const response = await request.get("/api/trpc/health.protectedPing");
  expect(response.status()).toBe(401);
});
