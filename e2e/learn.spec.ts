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

test("learner can submit a practice card and see evaluation feedback", async ({ page }) => {
  const email = `e2e-practice-${Date.now()}@example.com`;
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("Practice Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password1");
  await page.getByRole("button", { name: "Create account" }).click();
  await completeOnboarding(page);

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Today’s recommendation" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("link", { name: "Start recommended card" }).click();
  await expect(page.getByRole("heading", { name: "Learn" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit answer" })).toBeVisible();

  const radios = page.getByRole("radio");
  if ((await radios.count()) > 0) {
    await radios.first().check();
  } else if ((await page.getByLabel(/Blank /).count()) > 0) {
    await page.getByLabel(/Blank /).first().fill("sent");
  } else {
    await page.getByLabel("Your answer").fill(
      "The payment check failed, so I will rerun it and update the client tomorrow.",
    );
  }

  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(page.getByRole("heading", { name: "Evaluation" })).toBeVisible();
  await expect(page.getByText(/This is performance on this activity, not a skill estimate/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Next review" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remind me" })).toBeVisible();
  await page.getByRole("button", { name: "Explain this concept" }).click();
  await expect(page.getByRole("heading", { name: "Concept explanation" })).toBeVisible();
  await expect(page.getByText(/This does not change the evaluation score/i)).toBeVisible({ timeout: 20000 });
  await page.getByRole("button", { name: "Practice this concept" }).click();
  await expect(page.getByLabel("Concept check answer")).toBeVisible();
  await page.getByLabel("Concept check answer").fill("The migration ran longer than planned.");
  await page.getByRole("button", { name: "Submit concept check" }).click();
  await expect(
    page.getByText(/The concept check was understood|The concept check was not yet understood/i),
  ).toBeVisible();
});
