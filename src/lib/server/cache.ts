import { redisClient } from './redis';
import type { UserSession } from '#lib/modules/auth/types';

const DEFAULT_METRICS_CACHE_TTL_SECONDS = 300; // 5 menit
const DEFAULT_SESSION_CACHE_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

export class CacheManager {
	// ==========================================
	// 1. Session Fast-Path Cache
	// ==========================================
	static async getCachedSession(tokenHash: string): Promise<UserSession | null> {
		try {
			const cacheKey = `session:${tokenHash}`;
			const cachedRawData = await redisClient.get(cacheKey);
			if (!cachedRawData) return null;

			const parsedSession = JSON.parse(cachedRawData) as UserSession;
			// Kembalikan objek Date asli
			return {
				...parsedSession,
				expiresAt: new Date(parsedSession.expiresAt)
			};
		} catch (caughtError) {
			console.warn('[Cache] Gagal membaca session dari Redis:', caughtError);
			return null;
		}
	}

	static async setCachedSession(
		tokenHash: string,
		sessionData: UserSession,
		ttlSeconds = DEFAULT_SESSION_CACHE_TTL_SECONDS
	): Promise<void> {
		try {
			const cacheKey = `session:${tokenHash}`;
			await redisClient.set(cacheKey, JSON.stringify(sessionData), 'EX', ttlSeconds);
		} catch (caughtError) {
			console.warn('[Cache] Gagal menyimpan session ke Redis:', caughtError);
		}
	}

	static async invalidateCachedSession(tokenHash: string): Promise<void> {
		try {
			const cacheKey = `session:${tokenHash}`;
			await redisClient.del(cacheKey);
		} catch (caughtError) {
			console.warn('[Cache] Gagal menghapus session dari Redis:', caughtError);
		}
	}

	// ==========================================
	// 2. Dashboard Metrics Cache
	// ==========================================
	static async getCachedDashboardMetrics<T>(userId: string, periodKey: string): Promise<T | null> {
		try {
			const cacheKey = `cache:dashboard:${userId}:${periodKey}`;
			const cachedRawData = await redisClient.get(cacheKey);
			if (!cachedRawData) return null;

			const parsedData = JSON.parse(cachedRawData);
			if (parsedData && typeof parsedData === 'object') {
				const candidateTransactions = (parsedData as Record<string, unknown>).recentTransactions;
				if (Array.isArray(candidateTransactions)) {
					for (const transactionItem of candidateTransactions) {
						if (
							transactionItem &&
							typeof transactionItem === 'object' &&
							'transactionDate' in transactionItem
						) {
							(transactionItem as Record<string, unknown>).transactionDate = new Date(
								String((transactionItem as Record<string, unknown>).transactionDate)
							);
						}
					}
				}
			}

			return parsedData as T;
		} catch (caughtError) {
			console.warn('[Cache] Gagal membaca dashboard metrics dari Redis:', caughtError);
			return null;
		}
	}

	static async setCachedDashboardMetrics<T>(
		userId: string,
		periodKey: string,
		metricsData: T,
		ttlSeconds = DEFAULT_METRICS_CACHE_TTL_SECONDS
	): Promise<void> {
		try {
			const cacheKey = `cache:dashboard:${userId}:${periodKey}`;
			await redisClient.set(cacheKey, JSON.stringify(metricsData), 'EX', ttlSeconds);
		} catch (caughtError) {
			console.warn('[Cache] Gagal menyimpan dashboard metrics ke Redis:', caughtError);
		}
	}

	static async invalidateUserDashboardCache(userId: string): Promise<void> {
		try {
			const [dashboardKeys, analyticsKeys] = await Promise.all([
				redisClient.keys(`cache:dashboard:${userId}:*`),
				redisClient.keys(`cache:analytics:${userId}:*`)
			]);
			const allKeys = [...dashboardKeys, ...analyticsKeys];
			if (allKeys.length > 0) {
				await redisClient.del(...allKeys);
			}
		} catch (caughtError) {
			console.warn('[Cache] Gagal menginvalidasi dashboard/analytics cache:', caughtError);
		}
	}

	// ==========================================
	// 2B. Monthly Analytics Cache
	// ==========================================
	static async getCachedAnalytics<T>(cacheScopeKey: string): Promise<T | null> {
		try {
			const cachedRawData = await redisClient.get(cacheScopeKey);
			if (!cachedRawData) return null;

			const parsedData = JSON.parse(cachedRawData) as Record<string, unknown>;
			const reviveTransactionDates = (items: unknown) => {
				if (!Array.isArray(items)) return;
				for (const item of items) {
					if (item && typeof item === 'object' && 'transactionDate' in item) {
						(item as Record<string, unknown>).transactionDate = new Date(
							String((item as Record<string, unknown>).transactionDate)
						);
					}
					if (item && typeof item === 'object' && 'createdAt' in item) {
						(item as Record<string, unknown>).createdAt = new Date(
							String((item as Record<string, unknown>).createdAt)
						);
					}
					if (item && typeof item === 'object' && 'updatedAt' in item) {
						(item as Record<string, unknown>).updatedAt = new Date(
							String((item as Record<string, unknown>).updatedAt)
						);
					}
				}
			};

			reviveTransactionDates(parsedData.topExpenses);
			if (Array.isArray(parsedData.topDescriptions)) {
				for (const item of parsedData.topDescriptions) {
					if (item && typeof item === 'object' && 'lastDate' in item) {
						(item as Record<string, unknown>).lastDate = new Date(
							String((item as Record<string, unknown>).lastDate)
						);
					}
				}
			}

			return parsedData as T;
		} catch (caughtError) {
			console.warn('[Cache] Gagal membaca analytics dari Redis:', caughtError);
			return null;
		}
	}

	static async setCachedAnalytics<T>(
		cacheScopeKey: string,
		analyticsData: T,
		ttlSeconds = DEFAULT_METRICS_CACHE_TTL_SECONDS
	): Promise<void> {
		try {
			await redisClient.set(cacheScopeKey, JSON.stringify(analyticsData), 'EX', ttlSeconds);
		} catch (caughtError) {
			console.warn('[Cache] Gagal menyimpan analytics ke Redis:', caughtError);
		}
	}

	// ==========================================
	// 3. Generic Get-or-Set Helper
	// ==========================================
	static async getOrSet<T>(
		cacheKey: string,
		fetchFunction: () => Promise<T>,
		ttlSeconds = DEFAULT_METRICS_CACHE_TTL_SECONDS
	): Promise<T> {
		try {
			const cachedRawData = await redisClient.get(cacheKey);
			if (cachedRawData) {
				return JSON.parse(cachedRawData) as T;
			}
		} catch (caughtError) {
			console.warn(`[Cache] Error membaca key ${cacheKey}:`, caughtError);
		}

		const freshData = await fetchFunction();

		try {
			await redisClient.set(cacheKey, JSON.stringify(freshData), 'EX', ttlSeconds);
		} catch (caughtError) {
			console.warn(`[Cache] Error menyimpan key ${cacheKey}:`, caughtError);
		}

		return freshData;
	}
}
