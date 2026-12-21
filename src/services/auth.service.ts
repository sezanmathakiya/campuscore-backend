import bcrypt from "bcryptjs";
import { prisma } from "../config/database.js";
import type { RegisterInput } from "../validators/auth.validator.js";

export async function registerUser(data: RegisterInput) {
  const passwordHash = await bcrypt.hash(data.password, 12);

  return prisma.users.create({
    data: {
      username: data.username,
      email: data.email,
      password_hash: passwordHash
    },
    select: {
      id: true,
      username: true,
      email: true
    }
  });
}
