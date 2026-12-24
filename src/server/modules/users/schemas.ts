import { z } from "zod";

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(80),
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

export const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Password is required.").max(128),
});

export const sessionUserIdProbeSchema = z
  .object({
    userId: z.string().optional(),
  })
  .optional();

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
