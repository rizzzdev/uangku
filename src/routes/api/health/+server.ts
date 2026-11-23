import { prisma } from '#lib/db';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const startTime = performance.now();
	try {
		await prisma.$queryRaw`SELECT 1`;
		const databaseLatencyMs = Math.round(performance.now() - startTime);
		const processMemoryUsage = process.memoryUsage();

		return json({
			status: 'healthy',
			timestamp: new Date().toISOString(),
			databaseLatencyMs,
			memory: {
				rssInMegabytes: Math.round(processMemoryUsage.rss / 1024 / 1024),
				heapUsedInMegabytes: Math.round(processMemoryUsage.heapUsed / 1024 / 1024)
			}
		});
	} catch (error: unknown) {
		return json(
			{
				status: 'unhealthy',
				error: 'Database connection failed',
				details: error instanceof Error ? error.message : 'Unknown database error'
			},
			{ status: 503 }
		);
	}
};
