import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const databaseConnectionString =
	process.env.DATABASE_URL || 'postgresql://postgres:nightwitch96@localhost:5433/uangku_db';

const databaseAdapter = new PrismaPg({ connectionString: databaseConnectionString });

const globalForPrisma = globalThis as unknown as {
	prismaGlobalInstance?: PrismaClient;
};

export const prisma =
	globalForPrisma.prismaGlobalInstance ?? new PrismaClient({ adapter: databaseAdapter });

if (process.env.NODE_ENV !== 'production') {
	globalForPrisma.prismaGlobalInstance = prisma;
}

export * from '@prisma/client';
export { PrismaClient };
