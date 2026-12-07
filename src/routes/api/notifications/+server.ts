import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { prisma } from '#lib/db';
import { container } from '#lib/container';
import { userContextStorage } from '#lib/server/context';
import { evaluateBudgetAndDebtAlerts } from '#lib/modules/financial/notifications-helper';
import { getCurrentPeriodKey } from '#lib/utils/date';

export const GET: RequestHandler = async ({ locals }) => {
	const currentUser = locals.user;
	if (!currentUser) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const userId = currentUser.id;
	const periodKey = getCurrentPeriodKey();

	try {
		const [period, payables, receivables] = await userContextStorage.run({ userId }, () =>
			Promise.all([
				container.financialService.getBudgetPeriodByKey(periodKey),
				container.financialService.getDebtRecords('PAYABLE'),
				container.financialService.getDebtRecords('RECEIVABLE')
			])
		);

		const allocations = period
			? await userContextStorage.run({ userId }, () =>
					container.financialService.getBudgetAllocations(period.id)
				)
			: [];

		const candidates = evaluateBudgetAndDebtAlerts(periodKey, allocations, [
			...payables,
			...receivables
		]);

		for (const candidate of candidates) {
			const existing = await prisma.notification.findFirst({
				where: { userId, dedupeKey: candidate.dedupeKey }
			});
			if (!existing) {
				await prisma.notification.create({
					data: {
						userId,
						type: candidate.type,
						title: candidate.title,
						message: candidate.message,
						actionUrl: candidate.actionUrl,
						dedupeKey: candidate.dedupeKey
					}
				});
			}
		}
	} catch {
		// Abaikan kegagalan evaluasi agar tetap mengembalikan notifikasi tersimpan
	}

	const notifications = await prisma.notification.findMany({
		where: { userId },
		orderBy: { createdAt: 'desc' },
		take: 25
	});

	const unreadCount = notifications.filter((item) => !item.isRead).length;

	return json({ notifications, unreadCount });
};

export const POST: RequestHandler = async ({ locals, request }) => {
	const currentUser = locals.user;
	if (!currentUser) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const body = (await request.json().catch(() => ({}))) as { notificationId?: string };

	if (body.notificationId) {
		await prisma.notification.updateMany({
			where: { id: body.notificationId, userId: currentUser.id },
			data: { isRead: true }
		});
	} else {
		await prisma.notification.updateMany({
			where: { userId: currentUser.id, isRead: false },
			data: { isRead: true }
		});
	}

	return json({ ok: true });
};
