import { PrismaClient } from "../../prisma/generated/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function readEnv(key: "ACCELERATE_URL" | "DATABASE_URL"): string | undefined {
  if (typeof import.meta !== "undefined" && import.meta.env?.[key]) {
    return import.meta.env[key];
  }
  return process.env[key];
}

function createPrismaClient(): PrismaClient {
  const accelerateUrl = readEnv("ACCELERATE_URL");
  if (accelerateUrl) {
    return new PrismaClient({ accelerateUrl });
  }
  const databaseUrl = readEnv("DATABASE_URL");
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (typeof import.meta !== "undefined" && import.meta.env?.DEV) {
  globalForPrisma.prisma = prisma;
}
