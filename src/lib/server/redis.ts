import { Redis } from 'ioredis';

let singletonRedisClient: Redis | null = null;
let redisConnectionLogged = false;

export function getRedisClient(): Redis {
	if (!singletonRedisClient) {
		const redisConnectionString = process.env.REDIS_URL || 'redis://localhost:6380/0';

		singletonRedisClient = new Redis(redisConnectionString, {
			maxRetriesPerRequest: null,
			enableReadyCheck: false,
			retryStrategy(attemptCount: number) {
				const retryDelayMs = Math.min(attemptCount * 150, 3000);
				return retryDelayMs;
			},
			reconnectOnError(errorInstance: Error) {
				const targetErrorPatterns = ['READONLY', 'ECONNREFUSED'];
				return targetErrorPatterns.some((pattern) => errorInstance.message.includes(pattern));
			}
		});

		singletonRedisClient.on('connect', () => {
			if (!redisConnectionLogged) {
				console.log('✅ [Redis] Berhasil terhubung ke Redis Server.');
				redisConnectionLogged = true;
			}
		});

		singletonRedisClient.on('error', (caughtError: Error) => {
			// Cegah log spam jika Redis sedang offline
			if (!redisConnectionLogged) {
				console.warn('⚠️ [Redis Warning] Koneksi Redis mengalami kendala:', caughtError.message);
			}
		});
	}

	return singletonRedisClient;
}

export const redisClient = getRedisClient();

export async function isRedisHealthy(): Promise<boolean> {
	try {
		const pingResponse = await redisClient.ping();
		return pingResponse === 'PONG';
	} catch {
		return false;
	}
}
