import type { ConnectionOptions } from 'bullmq';

export function getBullMqConnectionOptions(): ConnectionOptions {
	const redisConnectionString = process.env.REDIS_URL || 'redis://localhost:6380/0';

	try {
		const parsedUrl = new URL(redisConnectionString);
		return {
			host: parsedUrl.hostname || 'localhost',
			port: parseInt(parsedUrl.port || '6380', 10),
			password: parsedUrl.password || undefined,
			db: parsedUrl.pathname ? parseInt(parsedUrl.pathname.replace('/', '') || '0', 10) : 0,
			maxRetriesPerRequest: null,
			enableReadyCheck: false
		};
	} catch {
		return {
			host: 'localhost',
			port: 6380,
			maxRetriesPerRequest: null,
			enableReadyCheck: false
		};
	}
}
