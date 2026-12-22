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
      password_hash: true, active: true, token_version: true, memberships: { select: { role: true, college_id: true } }
    }
  });

  const validPassword = await bcrypt.compare(
    data.password,
    user?.password_hash ?? await dummyHash
  );

  if (!user || !validPassword || !user.active || user.memberships.length !== 1) {
    return null;
  }

  const token = generateToken(user.id, user.token_version);

  return {
    token,
    expiresIn: 3600,
    user: {
      id: user.id,
      username: user.username,
      email: user.email, role: user.memberships[0].role, college_id: user.memberships[0].college_id
    }
  };
}
