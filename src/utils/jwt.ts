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

export function generateToken(userId: string, version: number) {
  return jwt.sign({ version }, secret, {
    subject: userId,
    expiresIn: "1h",
    algorithm: "HS256",
    issuer: "campuscore-api",
    audience: "campuscore-client"
  });
}

export function verifyToken(token: string): { id: string; version: number } {
  const decoded = jwt.verify(token, secret, {
    algorithms: ["HS256"],
    issuer: "campuscore-api",
    audience: "campuscore-client"
  });

  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(decoded.sub) ||
    typeof decoded.exp !== "number" ||
    typeof decoded.version !== "number" || !Number.isSafeInteger(decoded.version) || decoded.version < 0
  ) {
    throw new Error("Invalid token");
  }

  return { id: decoded.sub, version: decoded.version };
}
