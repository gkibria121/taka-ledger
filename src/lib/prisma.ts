import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Database is not configured. Add DATABASE_URL and DIRECT_URL to .env and run npm run db:deploy.",
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

interface PrismaGlobal {
  prismaPool?: Pool;
  prismaClient?: PrismaClient;
}

const globalForPrisma = globalThis as unknown as PrismaGlobal;

function resolveConnectionString(): string {
  const url =
    process.env.DATABASE_URL?.trim() || process.env.DIRECT_URL?.trim();
  if (!url) {
    throw new DatabaseNotConfiguredError();
  }
  return url;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL?.trim() || process.env.DIRECT_URL?.trim(),
  );
}

export function getPrisma(): PrismaClient {
  if (globalForPrisma.prismaClient) {
    return globalForPrisma.prismaClient;
  }

  const connectionString = resolveConnectionString();
  const pool =
    globalForPrisma.prismaPool ??
    new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    });

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter });

  globalForPrisma.prismaPool = pool;
  globalForPrisma.prismaClient = client;

  return client;
}
