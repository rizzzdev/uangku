import { prisma } from '#lib/db';
import { json } from '@sveltejs/kit';
import { isRedisHealthy, redisClient } from '#lib/server/redis';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const startTime = performance.now();
	try {
		await prisma.$queryRaw`SELECT 1`;
		const databaseLatencyMs = Math.round(performance.now() - startTime);

		const redisStartTime = performance.now();
		const redisHealthy = await isRedisHealthy();
		const redisLatencyMs = Math.round(performance.now() - redisStartTime);

		const processMemoryUsage = process.memoryUsage();

		return json({
			status: 'healthy',
			timestamp: new Date().toISOString(),
			services: {
				database: {
					status: 'connected',
					latencyMs: databaseLatencyMs
				},
				redis: {
					status: redisHealthy ? 'connected' : 'disconnected',
					latencyMs: redisLatencyMs
				}
			},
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
