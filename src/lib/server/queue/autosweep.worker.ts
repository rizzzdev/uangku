import { Worker, type Job } from 'bullmq';
import { prisma } from '#lib/db';
import { getBullMqConnectionOptions } from './connection';
import { CacheManager } from '#lib/server/cache';
import { computeAutoSweepRemainder } from '#lib/modules/financial/insights-helper';
import { getLocalPeriodDateRange, shiftPeriodKey } from '#lib/utils/date';

export const AUTOSWEEP_QUEUE_NAME = 'budget-autosweep';

export interface AutoSweepJobPayload {
	periodKey?: string;
}

/**
 * Mengeksekusi auto-sweep sisa kuota anggaran yang benar-benar belum terpakai
 * (allocated + carryover - spent) ke rekening tabungan target secara idempoten,
 * sekaligus membawa saldo carryover untuk kategori dengan rolloverUnused = true.
 */
export async function executeAutoSweep(periodKeyParam?: string): Promise<{
	sweptPeriodKey: string;
	transferredAmount: number;
	rolledOverAmount: number;
	destinationAccountId: string | null;
}> {
	const currentDate = new Date();
	const periodKey =
		periodKeyParam ||
		`${currentDate.getUTCFullYear()}-${String(currentDate.getUTCMonth() + 1).padStart(2, '0')}`;

	const budgetPeriod = await prisma.budgetPeriod.findFirst({
		where: {
			periodKey,
			deletedAt: null
		},
		include: {
			allocations: {
				where: { deletedAt: null },
				include: { category: true }
			},
			autoSweepAccount: true
		}
	});

	if (!budgetPeriod || !budgetPeriod.autoSweepAccountId || budgetPeriod.autoSweptAt) {
		return {
			sweptPeriodKey: periodKey,
			transferredAmount: 0,
			rolledOverAmount: 0,
			destinationAccountId: budgetPeriod?.autoSweepAccountId ?? null
		};
	}

	const { startDateTime, endDateTime } = getLocalPeriodDateRange(periodKey);

	// Hitung realisasi belanja per kategori pada periode tersebut
	const categoryExpenses = await prisma.transaction.groupBy({
		by: ['categoryId'],
		where: {
			deletedAt: null,
			createdBy: budgetPeriod.createdBy,
			type: 'EXPENSE',
			transactionDate: { gte: startDateTime, lte: endDateTime },
			categoryId: { not: null }
		},
		_sum: { amount: true }
	});

	const spentByCategory = new Map<string, number>();
	for (const expenseGroup of categoryExpenses) {
		if (expenseGroup.categoryId) {
			spentByCategory.set(expenseGroup.categoryId, Number(expenseGroup._sum.amount ?? 0));
		}
	}

	const calculationItems = budgetPeriod.allocations.map((allocationItem) => ({
		allocationId: allocationItem.id,
		categoryName: allocationItem.category?.name ?? 'Kategori',
		allocatedAmount: Number(allocationItem.allocatedAmount),
		carryoverAmount: Number(allocationItem.carryoverAmount ?? 0),
		spentAmount: spentByCategory.get(allocationItem.categoryId) ?? 0,
		rolloverUnused: allocationItem.rolloverUnused
	}));

	const calculation = computeAutoSweepRemainder(calculationItems);
	const nextPeriodKey = shiftPeriodKey(periodKey, 1);

	let actualTransferred = 0;

	await prisma.$transaction(async (tx) => {
		// 1. Proses Rollover untuk kategori yang mengaktifkan rolloverUnused
		const rolloverItems = budgetPeriod.allocations
			.map((allocationItem) => {
				const spent = spentByCategory.get(allocationItem.categoryId) ?? 0;
				const effectiveQuota =
					Number(allocationItem.allocatedAmount) + Number(allocationItem.carryoverAmount ?? 0);
				const unspent = Math.max(0, effectiveQuota - spent);
				return { allocationItem, unspent };
			})
			.filter((entry) => entry.allocationItem.rolloverUnused && entry.unspent > 0);

		if (rolloverItems.length > 0 && budgetPeriod.createdBy) {
			let nextPeriod = await tx.budgetPeriod.findFirst({
				where: {
					periodKey: nextPeriodKey,
					createdBy: budgetPeriod.createdBy,
					deletedAt: null
				}
			});

			if (!nextPeriod) {
				nextPeriod = await tx.budgetPeriod.create({
					data: {
						periodKey: nextPeriodKey,
						targetIncomeFix: budgetPeriod.targetIncomeFix,
						targetIncomePot: budgetPeriod.targetIncomePot,
						autoSweepAccountId: budgetPeriod.autoSweepAccountId,
						createdBy: budgetPeriod.createdBy
					}
				});
			}

			for (const entry of rolloverItems) {
				const existingNextAlloc = await tx.budgetAllocation.findFirst({
					where: {
						periodId: nextPeriod.id,
						categoryId: entry.allocationItem.categoryId,
						deletedAt: null
					}
				});

				if (existingNextAlloc) {
					await tx.budgetAllocation.update({
						where: { id: existingNextAlloc.id },
						data: {
							carryoverAmount: Number(existingNextAlloc.carryoverAmount) + entry.unspent,
							updatedBy: budgetPeriod.createdBy
						}
					});
				} else {
					await tx.budgetAllocation.create({
						data: {
							periodId: nextPeriod.id,
							categoryId: entry.allocationItem.categoryId,
							allocatedAmount: entry.allocationItem.allocatedAmount,
							rolloverUnused: true,
							carryoverAmount: entry.unspent,
							createdBy: budgetPeriod.createdBy
						}
					});
				}
			}
		}

		// 2. Eksekusi Transfer Auto-Sweep nyata dari rekening operasional ke rekening tabungan tujuan
		if (calculation.totalSweepableAmount > 0 && budgetPeriod.createdBy && budgetPeriod.autoSweepAccountId) {
			const sourceAccount = await tx.account.findFirst({
				where: {
					createdBy: budgetPeriod.createdBy,
					deletedAt: null,
					type: { in: ['REGULAR', 'CASH'] },
					id: { not: budgetPeriod.autoSweepAccountId },
					balance: { gte: calculation.totalSweepableAmount }
				},
				orderBy: { balance: 'desc' }
			});

			if (sourceAccount) {
				await tx.transaction.create({
					data: {
						accountId: sourceAccount.id,
						toAccountId: budgetPeriod.autoSweepAccountId,
						type: 'TRANSFER',
						amount: calculation.totalSweepableAmount,
						transactionDate: new Date(),
						description: `Auto-Sweep Sisa Anggaran ${periodKey}`,
						createdBy: budgetPeriod.createdBy
					}
				});

				await tx.account.update({
					where: { id: sourceAccount.id },
					data: { balance: { decrement: calculation.totalSweepableAmount } }
				});

				await tx.account.update({
					where: { id: budgetPeriod.autoSweepAccountId },
					data: { balance: { increment: calculation.totalSweepableAmount } }
				});

				await tx.notification.create({
					data: {
						userId: budgetPeriod.createdBy,
						type: 'AUTO_SWEEP_DONE',
						title: `Auto-Sweep ${periodKey} Berhasil`,
						message: `Sisa anggaran Rp ${calculation.totalSweepableAmount.toLocaleString('id-ID')} otomatis dipindahkan ke ${budgetPeriod.autoSweepAccount?.name ?? 'Tabungan'}.`,
						actionUrl: '/budgets',
						dedupeKey: `autosweep:${periodKey}`
					}
				});

				actualTransferred = calculation.totalSweepableAmount;
			}
		}

		// 3. Tandai periode sudah di-sweep agar idempoten
		await tx.budgetPeriod.update({
			where: { id: budgetPeriod.id },
			data: {
				autoSweptAt: new Date(),
				autoSweptAmount: actualTransferred
			}
		});
	});

	if (budgetPeriod.createdBy) {
		await CacheManager.invalidateUserDashboardCache(budgetPeriod.createdBy);
	}

	return {
		sweptPeriodKey: periodKey,
		transferredAmount: actualTransferred,
		rolledOverAmount: calculation.totalRolloverAmount,
		destinationAccountId: budgetPeriod.autoSweepAccountId
	};
}

export function initializeAutoSweepWorker(): Worker | null {
	try {
		const connectionOptions = getBullMqConnectionOptions();

		const autoSweepWorker = new Worker(
			AUTOSWEEP_QUEUE_NAME,
			async (job: Job) => {
				console.log(`[BullMQ AutoSweep] Memproses job: ${job.name} (ID: ${job.id})`);
				const payload = job.data as AutoSweepJobPayload | undefined;
				const sweepResult = await executeAutoSweep(payload?.periodKey);
				console.log(
					`[BullMQ AutoSweep] Sukses auto-sweep periode ${sweepResult.sweptPeriodKey}, nominal: Rp ${sweepResult.transferredAmount}`
				);
				return sweepResult;
			},
			{
				connection: connectionOptions,
				concurrency: 1
			}
		);

		autoSweepWorker.on('failed', (job, caughtError) => {
			console.error(`[BullMQ AutoSweep Error] Job ${job?.name} gagal:`, caughtError.message);
		});

		return autoSweepWorker;
	} catch (caughtError) {
		console.warn('[BullMQ] Gagal menginisialisasi auto-sweep worker:', caughtError);
		return null;
	}
}
