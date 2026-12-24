import { expect, test } from "@playwright/test";

async function completeOnboarding(page: import("@playwright/test").Page) {
  await expect(page.getByRole("heading", { name: /welcome/i })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByLabel("Native language")).toBeVisible();
  await page.getByLabel("Native language").selectOption({ label: "Persian · فارسی" });
  await page.getByLabel("Preferred explanation language").selectOption({ label: "English · English" });
  await page.getByLabel("Interface language").selectOption({ label: "English · English" });
  await page.getByLabel("Target language").selectOption({ label: "English · English" });
  await page.getByRole("button", { name: "Save languages" }).click();

  await expect(page.getByRole("heading", { name: "Goals" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save goals" })).toBeVisible();
  await page.getByRole("checkbox", { name: /General English/i }).check();
  await page.getByRole("button", { name: "Save goals" }).click();

  await expect(page.getByRole("button", { name: "Save topics" })).toBeVisible();
  await page.getByRole("button", { name: "Save topics" }).click();

  await page.getByRole("button", { name: "Start or resume diagnostic" }).click();

  for (let index = 0; index < 8; index += 1) {
    await expect(page.getByRole("button", { name: "Submit answer" })).toBeVisible();
    const radios = page.getByRole("radio");
    if ((await radios.count()) > 0) {
      await radios.first().check();
    } else {
      await page.getByLabel("Diagnostic response").fill(
        "I missed the meeting because I was ill and I can talk tomorrow about the decision and the next step.",
      );
    }
    await page.getByRole("button", { name: "Submit answer" }).click();
  }

  await expect(page.getByRole("heading", { name: "Skills" })).toBeVisible();
}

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

  await completeOnboarding(page);
  await page.goto("/dashboard");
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
