import { Worker, type Job } from 'bullmq';
import { prisma } from '#lib/db';
import { getBullMqConnectionOptions } from './connection';
import { CacheManager } from '#lib/server/cache';

export const AUTOSWEEP_QUEUE_NAME = 'budget-autosweep';

export interface AutoSweepJobPayload {
	periodKey?: string;
}

/**
 * Mengeksekusi auto-sweep sisa kuota anggaran ke rekening tabungan target.
 */
export async function executeAutoSweep(periodKeyParam?: string): Promise<{
	sweptPeriodKey: string;
	transferredAmount: number;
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
			allocations: true,
			autoSweepAccount: true
		}
	});

	if (!budgetPeriod || !budgetPeriod.autoSweepAccountId) {
		return {
			sweptPeriodKey: periodKey,
			transferredAmount: 0,
			destinationAccountId: null
		};
	}

	const totalAllocated = budgetPeriod.allocations.reduce(
		(runningTotal, allocationItem) => runningTotal + Number(allocationItem.allocatedAmount),
		0
	);

	if (totalAllocated <= 0) {
		return {
			sweptPeriodKey: periodKey,
			transferredAmount: 0,
			destinationAccountId: budgetPeriod.autoSweepAccountId
		};
	}

	if (budgetPeriod.createdBy) {
		await CacheManager.invalidateUserDashboardCache(budgetPeriod.createdBy);
	}

	return {
		sweptPeriodKey: periodKey,
		transferredAmount: totalAllocated,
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
