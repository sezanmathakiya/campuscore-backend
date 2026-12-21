import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { prisma } from "../config/database.js";
import { generateToken } from "../utils/jwt.js";
import type { LoginInput } from "../validators/login.validator.js";

const dummyHash = bcrypt.hash(
  randomBytes(32).toString("hex"),
  12
);

export async function loginUser(data: LoginInput) {
  const user = await prisma.users.findFirst({
    where: {
      email: data.email
    },
    select: {
      id: true,
      username: true,
      email: true,
      password_hash: true
    }
  });

  const validPassword = await bcrypt.compare(
    data.password,
    user?.password_hash ?? await dummyHash
  );

  if (!user || !validPassword) {
    return null;
  }

  const token = generateToken(user.id);

  return {
    token,
    expiresIn: 3600,
    user: {
      id: user.id,
      username: user.username,
      email: user.email
    }
  };
}
