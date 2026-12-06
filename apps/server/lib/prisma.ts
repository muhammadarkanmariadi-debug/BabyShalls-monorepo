import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

const globalForPrisma = globalThis as unknown as {
  __babyshallsPrisma?: PrismaClient;
  __babyshallsPgPool?: Pool;
};

function createPrismaClient(): { client: PrismaClient; pool: Pool } {
  const connectionString =
    process.env.DATABASE_URL?.trim() ||
    'postgresql://postgres:postgres@localhost:5432/babyshalls_db';

  const pool = new Pool({
    connectionString,
    max: 10,
  });

  const adapter = new PrismaPg(pool);
  return {
    client: new PrismaClient({ adapter }),
    pool,
  };
}

const existingClient = globalForPrisma.__babyshallsPrisma;
const created = existingClient ? null : createPrismaClient();

export const prisma: PrismaClient = existingClient ?? created!.client;
const activePool: Pool | undefined = globalForPrisma.__babyshallsPgPool ?? created?.pool;

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__babyshallsPrisma = prisma;
  if (activePool) {
    globalForPrisma.__babyshallsPgPool = activePool;
  }
} else if (activePool) {
  globalForPrisma.__babyshallsPgPool = activePool;
}

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
  const pool = globalForPrisma.__babyshallsPgPool;
  if (pool) {
    globalForPrisma.__babyshallsPgPool = undefined;
    await pool.end();
  }
}
