import { z } from "zod";

export const loginSchema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .max(254)
    .email("Invalid email address"),

  password: z.string()
    .min(1, "Password is required")
    .refine(
      value => Buffer.byteLength(value, "utf8") <= 72,
      "Password is too long"
    )
}).strict();

export type LoginInput = z.infer<typeof loginSchema>;
