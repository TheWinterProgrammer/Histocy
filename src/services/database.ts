/**
 * Prisma Database Service
 * Centralized database client for PostgreSQL operations
 */

import { PrismaClient } from '@prisma/client';
import { createLogger } from '../utils/logger';

const logger = createLogger('Database');

// Prisma client options
const prismaOptions = {
  log: process.env.NODE_ENV === 'development' 
    ? [
        { emit: 'event' as const, level: 'query' },
        { emit: 'stdout' as const, level: 'info' },
        { emit: 'stdout' as const, level: 'warn' },
        { emit: 'stdout' as const, level: 'error' },
      ]
    : [
        { emit: 'stdout' as const, level: 'error' },
      ],
};

// Singleton instance
let prismaInstance: PrismaClient | null = null;

/**
 * Get or create Prisma client instance
 */
export function getPrismaClient(): PrismaClient {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient(prismaOptions);
    
    // Log query events in development
    if (process.env.NODE_ENV === 'development') {
      // @ts-ignore - Prisma event typing
      prismaInstance.$on('query', (e: any) => {
        logger.debug(`Prisma Query: ${e.query.substring(0, 100)}...`, {
          duration: `${e.duration}ms`,
        });
      });
    }

    logger.info('Prisma client initialized');
  }
  return prismaInstance;
}

/**
 * Disconnect from database
 * Call this during graceful shutdown
 */
export async function disconnectDatabase(): Promise<void> {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
    logger.info('Database disconnected');
  }
}

/**
 * Check database connection
 */
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    const prisma = getPrismaClient();
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error('Database connection failed', { error });
    return false;
  }
}

/**
 * Execute a transaction with automatic rollback on error
 */
export async function withTransaction<T>(
  callback: (tx: PrismaClient) => Promise<T>
): Promise<T> {
  const prisma = getPrismaClient();
  return await prisma.$transaction(async (tx) => {
    return await callback(tx as unknown as PrismaClient);
  });
}

// Export singleton for convenience
export const prisma = getPrismaClient();
