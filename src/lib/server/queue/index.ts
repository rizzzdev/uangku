export * from './connection';
export * from './savings.worker';
export * from './autosweep.worker';
export * from './recurring.worker';
export * from './scheduler';

import { initializeSavingsWorker } from './savings.worker';
import { initializeAutoSweepWorker } from './autosweep.worker';
import { initializeRecurringWorker } from './recurring.worker';
import { initializeSchedulerJobs } from './scheduler';

let queuesInitialized = false;

export async function bootstrapBackgroundWorkers(): Promise<void> {
	if (queuesInitialized) return;
	queuesInitialized = true;

	try {
		initializeSavingsWorker();
		initializeAutoSweepWorker();
		initializeRecurringWorker();
		await initializeSchedulerJobs();
	} catch (caughtError) {
		console.warn(
			'⚠️ [BullMQ Bootstrap] Warning saat inisialisasi background workers:',
			caughtError
		);
	}
}
