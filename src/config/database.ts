import "dotenv/config";
import fs from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing");
}

const url = new URL(process.env.DATABASE_URL);
url.search = "";

const adapter = new PrismaPg(
  {
    connectionString: url.toString(),
    ssl: (process.env.NODE_ENV === "test" && url.hostname === "127.0.0.1" && url.pathname.startsWith("/campuscore_regression_")) ? false : {
      ca: fs.readFileSync(
        "./certs/prod-ca-2021.crt",
        "utf8"
      ),
      rejectUnauthorized: true
    },
    max: 5,
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 30000
  },
  {
    schema: "campuscore"
  }
);

export const prisma = new PrismaClient({
  adapter
});

export async function connectDatabase() {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;

  console.log("PostgreSQL Connected Successfully");
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
}