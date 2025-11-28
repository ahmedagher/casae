import { PrismaClient } from '@prisma/client';

/**
 * Type for extending the Node.js global object to safely reuse
 * a single instance of PrismaClient across hot reloads in development.
 */
type GlobalForPrisma = typeof globalThis & {
  prisma?: PrismaClient;
};

// Extend globalThis with strongly-typed property
const globalForPrisma: GlobalForPrisma = globalThis as GlobalForPrisma;

/**
 * Prisma client singleton:
 * - In development: Reuse the client across hot reloads to prevent
 *   exhausting database connections.
 * - In production: Always instantiate a new client.
 */
export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development'
      ? (['query', 'error', 'warn'] as const)
      : (['error'] as const),
  });

/**
 * Attach the Prisma client to the global object in development for singleton behaviour.
 * Do NOT do this in production to avoid possible memory leaks.
 */
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
