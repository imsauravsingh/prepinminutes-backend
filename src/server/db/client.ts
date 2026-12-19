import { AsyncLocalStorage } from "node:async_hooks";
import { getSecrets } from "../config/secrets";
import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

type RequestDbStore = { client: PrismaClient | null };
const requestDbStorage = new AsyncLocalStorage<RequestDbStore>();

function isCloudflareWorkersRuntime(): boolean {
  return (
    (typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers") ||
    typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== "undefined"
  );
}

function createPrismaClient(connectionString: string, useNeonWs: boolean): PrismaClient {
  if (useNeonWs) {
    // Use Cloudflare Workers' native WebSocket for Neon serverless driver (supports full transactions & upserts).
    if (typeof globalThis.WebSocket !== "undefined") {
      neonConfig.webSocketConstructor = globalThis.WebSocket;
    }
    const adapter = new PrismaNeon({ connectionString });
    return new PrismaClient({
      adapter,
      log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
    });
  }

  return new PrismaClient({
    adapter: new PrismaPg(new Pool({ connectionString })),
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });
}

/**
 * Runs a Cloudflare Worker request inside an isolated, lazy per-request Prisma client scope.
 * Avoids cross-request socket reuse hangs while supporting full PostgreSQL transactions (upsert, createMany, $transaction).
 */
export async function runWithRequestDb<T>(
  fn: () => Promise<T>,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<T> {
  const store: RequestDbStore = { client: null };
  try {
    return await requestDbStorage.run(store, fn);
  } finally {
    if (store.client) {
      const cleanup = store.client.$disconnect().catch(() => {});
      if (waitUntil) {
        waitUntil(cleanup);
      } else {
        await cleanup;
      }
    }
  }
}

let prismaInstance: PrismaClient | null = null;

export function getDb(): PrismaClient {
  const isWorker = isCloudflareWorkersRuntime();
  const secrets = getSecrets();
  const connectionString = secrets.DATABASE_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  // On Cloudflare Workers, always use a request-scoped PrismaNeon (WebSocket) client.
  if (isWorker) {
    const store = requestDbStorage.getStore();
    if (store) {
      if (!store.client) {
        store.client = createPrismaClient(connectionString, connectionString.includes("neon.tech"));
      }
      return store.client;
    }
    return createPrismaClient(connectionString, connectionString.includes("neon.tech"));
  }

  if (global.__prisma) return global.__prisma;
  if (prismaInstance) return prismaInstance;

  prismaInstance = createPrismaClient(connectionString, false);

  if (process.env.NODE_ENV !== "production") {
    global.__prisma = prismaInstance;
  }

  return prismaInstance;
}

export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getDb();
    const val = (client as unknown as Record<string, unknown>)[prop as string];
    return typeof val === "function" ? val.bind(client) : val;
  },
});

/**
 * Enforces candidate tenant isolation on every downstream query.
 * Resolves the candidate User record by internal `id`, `googleId` (Google SSO), or `clerkId` (Clerk).
 */
export async function withCandidateContext(candidateIdentifier: string) {
  if (!candidateIdentifier || candidateIdentifier.trim() === "") {
    throw new Error(
      "UNAUTHORIZED: Candidate context requires a valid user identifier.",
    );
  }

  const trimmed = candidateIdentifier.trim();

  const user = await db.user.findFirst({
    where: {
      OR: [
        { id: trimmed },
        { email: trimmed },
        { googleId: trimmed },
        { username: trimmed },
        { clerkId: trimmed },
      ],
    },
    include: { profile: true, subscription: true },
  });

  if (!user) {
    throw new Error(
      `NOT_FOUND: No registered candidate profile found for identifier: ${trimmed}`,
    );
  }

  return {
    userId: user.id,
    user,
    googleId: user.googleId ?? null,
    username: user.username ?? null,
    clerkId: user.clerkId,
    email: user.email,
    profile: user.profile,
    subscription: user.subscription,
  };
}

