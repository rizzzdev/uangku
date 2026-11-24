import type { Handle } from '@sveltejs/kit/hooks';
import { container } from '#lib/container';
import { userContextStorage } from '#lib/server/context';
import { bootstrapBackgroundWorkers } from '#lib/server/queue';

// Inisialisasi background workers BullMQ
bootstrapBackgroundWorkers();

// Auto-Purge Sliding Window In-Memory Rate Limiter (Zero Memory Leak)
interface RateLimitBucket {
	timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitBucket>();
const RATE_LIMIT_WINDOW_MILLISECONDS = 60 * 1000; // 1 Menit
const MAX_REQUESTS_PER_WINDOW = 120; // 120 requests / menit
const PURGE_INTERVAL_MILLISECONDS = 60 * 1000; // Bersihkan setiap 1 menit

// Periodic garbage collection to ensure zero memory leak
const purgeTimer = setInterval(() => {
	const currentTime = Date.now();
	for (const [clientIdentifier, bucket] of rateLimitStore.entries()) {
		bucket.timestamps = bucket.timestamps.filter(
			(timestamp) => currentTime - timestamp < RATE_LIMIT_WINDOW_MILLISECONDS
		);
		if (bucket.timestamps.length === 0) {
			rateLimitStore.delete(clientIdentifier);
		}
	}
}, PURGE_INTERVAL_MILLISECONDS);

// Unref timer so it doesn't prevent Node/Bun from shutting down
if (purgeTimer.unref) {
	purgeTimer.unref();
}

function checkRateLimit(clientIdentifier: string): boolean {
	const currentTime = Date.now();
	let bucket = rateLimitStore.get(clientIdentifier);

	if (!bucket) {
		bucket = { timestamps: [] };
		rateLimitStore.set(clientIdentifier, bucket);
	}

	bucket.timestamps = bucket.timestamps.filter(
		(timestamp) => currentTime - timestamp < RATE_LIMIT_WINDOW_MILLISECONDS
	);

	if (bucket.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
		return false; // Rate limit exceeded
	}

	bucket.timestamps.push(currentTime);
	return true; // Allowed
}

export const handle: Handle = async ({ event, resolve }) => {
	const clientIpAddress =
		event.request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
		event.request.headers.get('x-real-ip') ||
		'127.0.0.1';

	// Rate Limiting check (skip for healthcheck and static uploads)
	const requestPath = event.url.pathname;
	const isExcludedFromRateLimit =
		requestPath.startsWith('/api/health') || requestPath.startsWith('/uploads');

	if (!isExcludedFromRateLimit && !checkRateLimit(clientIpAddress)) {
		return new Response('Too Many Requests. Mohon tunggu beberapa saat sebelum mencoba kembali.', {
			status: 429,
			headers: {
				'Retry-After': '60',
				'Content-Type': 'text/plain; charset=utf-8'
			}
		});
	}

	// OWASP Verified Session Resolution
	let resolvedUserId: string | null = null;
	const rawSessionCookie = event.cookies.get('session_token');
	if (rawSessionCookie) {
		const verifiedSession = await container.authService.validateSession(rawSessionCookie);
		event.locals.user = verifiedSession ? verifiedSession.user : null;
		event.locals.session = verifiedSession;
		if (verifiedSession) {
			resolvedUserId = verifiedSession.userId;
		}
	} else {
		event.locals.user = null;
		event.locals.session = null;
	}

	const isPublicRoute =
		requestPath.startsWith('/auth/login') ||
		requestPath.startsWith('/auth/register') ||
		requestPath.startsWith('/api/health') ||
		requestPath.startsWith('/uploads');

	// If user is not authenticated and accessing a protected route, redirect to login
	if (!resolvedUserId && !isPublicRoute) {
		return new Response(null, {
			status: 303,
			headers: { Location: '/auth/login' }
		});
	}

	// If user is already authenticated and accessing login or register, redirect to dashboard
	if (
		resolvedUserId &&
		(requestPath === '/auth/login' || requestPath === '/auth/register')
	) {
		return new Response(null, {
			status: 303,
			headers: { Location: '/dashboard' }
		});
	}

	const response = await userContextStorage.run(
		{ userId: resolvedUserId || 'anonymous' },
		async () => {
			return await resolve(event);
		}
	);

	// OWASP Top 10 Security Headers
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

	return response;
};
