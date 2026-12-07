import { Queue } from 'bullmq';
import { getBullMqConnectionOptions } from './connection';
import { SAVINGS_QUEUE_NAME } from './savings.worker';
import { AUTOSWEEP_QUEUE_NAME } from './autosweep.worker';
import { RECURRING_QUEUE_NAME } from './recurring.worker';

let savingsQueueInstance: Queue | null = null;
let autoSweepQueueInstance: Queue | null = null;
let recurringQueueInstance: Queue | null = null;

export function getSavingsQueue(): Queue {
	if (!savingsQueueInstance) {
		const connectionOptions = getBullMqConnectionOptions();
		savingsQueueInstance = new Queue(SAVINGS_QUEUE_NAME, {
			connection: connectionOptions
		});
	}
	return savingsQueueInstance;
}

export function getAutoSweepQueue(): Queue {
	if (!autoSweepQueueInstance) {
		const connectionOptions = getBullMqConnectionOptions();
		autoSweepQueueInstance = new Queue(AUTOSWEEP_QUEUE_NAME, {
			connection: connectionOptions
		});
	}
	return autoSweepQueueInstance;
}

export function getRecurringQueue(): Queue {
	if (!recurringQueueInstance) {
		const connectionOptions = getBullMqConnectionOptions();
		recurringQueueInstance = new Queue(RECURRING_QUEUE_NAME, {
			connection: connectionOptions
		});
	}
	return recurringQueueInstance;
}

/**
 * Mendaftarkan cron scheduler pekerjaan otomatis ke BullMQ.
 */
export async function initializeSchedulerJobs(): Promise<void> {
	try {
		const savingsQueue = getSavingsQueue();
		const autoSweepQueue = getAutoSweepQueue();
		const recurringQueue = getRecurringQueue();

		// 1. Akrual Bunga Harian (Setiap Hari Pukul 23:59 WIB)
		await savingsQueue.upsertJobScheduler(
			'scheduler-daily-accrual',
			{
				pattern: '59 23 * * *'
			},
			{
				name: 'savings-daily-accrual',
				data: {}
			}
		);

		// 2. Pembukuan & Pencairan Bunga Bulanan (Tanggal 1 Setiap Bulan Pukul 00:01 WIB)
		await savingsQueue.upsertJobScheduler(
			'scheduler-monthly-settlement',
			{
				pattern: '1 0 1 * *'
			},
			{
				name: 'savings-monthly-settlement',
				data: {}
			}
		);

		// 3. Auto-Sweep Sisa Anggaran (Tanggal 1 Setiap Bulan Pukul 00:05 WIB)
		await autoSweepQueue.upsertJobScheduler(
			'scheduler-autosweep-closing-book',
			{
				pattern: '5 0 1 * *'
			},
			{
				name: 'auto-sweep-closing-book',
				data: {}
			}
		);

		// 4. Transaksi Berulang & Pengingat Tagihan (Setiap Hari Pukul 00:10 WIB)
		await recurringQueue.upsertJobScheduler(
			'scheduler-daily-recurring',
			{
				pattern: '10 0 * * *'
			},
			{
				name: 'recurring-daily-check',
				data: {}
			}
		);

		console.log('🕒 [BullMQ Scheduler] Seluruh cron scheduler otomatis berhasil didaftarkan.');
	} catch (caughtError) {
		console.warn('⚠️ [BullMQ Scheduler] Gagal mendaftarkan scheduler:', caughtError);
	}
}

/**
 * Pemicu manual instan untuk pengujian atau eksekusi ad-hoc
 */
export async function triggerDailyAccrualNow(accrualDateString?: string) {
	const savingsQueue = getSavingsQueue();
	return await savingsQueue.add('savings-daily-accrual', { accrualDateString });
}

export async function triggerMonthlySettlementNow(targetPeriodKey?: string) {
	const savingsQueue = getSavingsQueue();
	return await savingsQueue.add('savings-monthly-settlement', { targetPeriodKey });
}

export async function triggerAutoSweepNow(periodKey?: string) {
	const autoSweepQueue = getAutoSweepQueue();
	return await autoSweepQueue.add('auto-sweep-closing-book', { periodKey });
}
