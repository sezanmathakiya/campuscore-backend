import { z } from "zod";

export const registerSchema = z.object({
  role: z.enum(["faculty", "student"]),
  username: z.string()
    .trim()
    .min(3, "Username must contain at least 3 characters")
    .max(50, "Username is too long"),

  email: z.string()
    .trim()
    .toLowerCase()
    .max(254)
    .email("Invalid email address"),

  password: z.string()
    .min(12, "Password must contain at least 12 characters")
    .refine(
      value => Buffer.byteLength(value, "utf8") <= 72,
      "Password must not exceed 72 bytes"
    )
}).strict();

export type RegisterInput = z.infer<typeof registerSchema>;
