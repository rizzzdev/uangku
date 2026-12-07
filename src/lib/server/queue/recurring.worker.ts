import { Worker, type Job } from 'bullmq';
import { prisma } from '#lib/db';
import { getBullMqConnectionOptions } from './connection';
import { CacheManager } from '#lib/server/cache';
import { computeNextRunDate } from '#lib/modules/financial/recurring-helper';

export const RECURRING_QUEUE_NAME = 'recurring-transactions';

/**
 * Memproses semua template transaksi berulang yang sudah jatuh tempo (nextRunDate <= now).
 */
export async function executeDueRecurringTransactions(referenceDate: Date = new Date()): Promise<{
	processedCount: number;
	createdTransactionsCount: number;
	remindersCreatedCount: number;
}> {
	const dueTemplates = await prisma.recurringTransaction.findMany({
		where: {
			deletedAt: null,
			isActive: true,
			nextRunDate: { lte: referenceDate }
		},
		include: {
			account: true
		}
	});

	let processedCount = 0;
	let createdTransactionsCount = 0;
	let remindersCreatedCount = 0;
	const affectedUserIds = new Set<string>();

	for (const template of dueTemplates) {
		const nextDate = computeNextRunDate(template.nextRunDate, template.frequency);

		await prisma.$transaction(async (tx) => {
			if (template.autoCreate) {
				await tx.transaction.create({
					data: {
						accountId: template.accountId,
						toAccountId: template.toAccountId,
						categoryId: template.categoryId,
						recurringTemplateId: template.id,
						type: template.type,
						amount: template.amount,
						transactionDate: template.nextRunDate,
						description: template.description,
						createdBy: template.createdBy
					}
				});

				const numericAmount = Number(template.amount);
				if (template.type === 'INCOME') {
					await tx.account.update({
						where: { id: template.accountId },
						data: { balance: { increment: numericAmount } }
					});
				} else if (template.type === 'EXPENSE') {
					await tx.account.update({
						where: { id: template.accountId },
						data: { balance: { decrement: numericAmount } }
					});
				} else if (template.type === 'TRANSFER' && template.toAccountId) {
					await tx.account.update({
						where: { id: template.accountId },
						data: { balance: { decrement: numericAmount } }
					});
					await tx.account.update({
						where: { id: template.toAccountId },
						data: { balance: { increment: numericAmount } }
					});
				}

				createdTransactionsCount++;
			} else if (template.createdBy) {
				await tx.notification.create({
					data: {
						userId: template.createdBy,
						type: 'RECURRING_DUE',
						title: `Pengingat Tagihan: ${template.description}`,
						message: `Tagihan rutin Rp ${Number(template.amount).toLocaleString('id-ID')} jatuh tempo pada ${template.nextRunDate.toISOString().slice(0, 10)}.`,
						actionUrl: '/transactions',
						dedupeKey: `recurring:${template.id}:${template.nextRunDate.toISOString().slice(0, 10)}`
					}
				});
				remindersCreatedCount++;
			}

			await tx.recurringTransaction.update({
				where: { id: template.id },
				data: {
					lastRunDate: template.nextRunDate,
					nextRunDate: nextDate
				}
			});
		});

		if (template.createdBy) {
			affectedUserIds.add(template.createdBy);
		}
		processedCount++;
	}

	for (const userId of affectedUserIds) {
		await CacheManager.invalidateUserDashboardCache(userId);
	}

	return {
		processedCount,
		createdTransactionsCount,
		remindersCreatedCount
	};
}

export function initializeRecurringWorker(): Worker | null {
	try {
		const connectionOptions = getBullMqConnectionOptions();
		return new Worker(
			RECURRING_QUEUE_NAME,
			async (_job: Job) => await executeDueRecurringTransactions(),
			{ connection: connectionOptions, concurrency: 1 }
		);
	} catch (caughtError) {
		console.warn('[BullMQ] Gagal menginisialisasi recurring worker:', caughtError);
		return null;
	}
}
