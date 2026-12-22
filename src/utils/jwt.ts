import "dotenv/config";
import jwt from "jsonwebtoken";

function getSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 64) {
    throw new Error("Invalid JWT_SECRET");
  }

  return secret;
}

if (process.env.JWT_EXPIRES_IN !== "1h") {
  throw new Error("JWT_EXPIRES_IN must be 1h");
}

const secret = getSecret();

export function generateToken(userId: string) {
  return jwt.sign({}, secret, {
    subject: userId,
    expiresIn: "1h",
    algorithm: "HS256",
    issuer: "campuscore-api",
    audience: "campuscore-client"
  });
}

export function verifyToken(token: string): string {
  const decoded = jwt.verify(token, secret, {
    algorithms: ["HS256"],
    issuer: "campuscore-api",
    audience: "campuscore-client"
  });

  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string" ||
    typeof decoded.exp !== "number"
  ) {
    throw new Error("Invalid token");
  }

  return decoded.sub;
}
