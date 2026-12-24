import { describe, expect, it } from "vitest";
import { signInSchema, signUpSchema } from "./schemas";

describe("auth schemas", () => {
  it("accepts a valid sign-up payload", () => {
    expect(
      signUpSchema.parse({
        name: "Ada Lovelace",
        email: "ada@example.com",
        password: "password1",
      }),
    ).toMatchObject({ email: "ada@example.com" });
  });

  it("rejects short passwords and invalid emails", () => {
    expect(signUpSchema.safeParse({ name: "Ada", email: "ada@example.com", password: "short" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "not-an-email", password: "password1" }).success).toBe(false);
  });
});
