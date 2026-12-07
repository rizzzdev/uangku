import type { RecurrenceFrequencyEnum, RecurringTransactionEntity } from './types';

/**
 * Menghitung tanggal eksekusi berikutnya berdasarkan frekuensi berulang
 * dengan penanganan aman untuk tanggal akhir bulan (misal 31 Jan -> 28 Feb).
 */
export function computeNextRunDate(
	currentDate: Date,
	frequency: RecurrenceFrequencyEnum
): Date {
	const nextDate = new Date(currentDate.getTime());

	switch (frequency) {
		case 'DAILY':
			nextDate.setUTCDate(nextDate.getUTCDate() + 1);
			return nextDate;
		case 'WEEKLY':
			nextDate.setUTCDate(nextDate.getUTCDate() + 7);
			return nextDate;
		case 'MONTHLY': {
			const originalDay = nextDate.getUTCDate();
			nextDate.setUTCDate(1);
			nextDate.setUTCMonth(nextDate.getUTCMonth() + 1);
			const daysInTargetMonth = new Date(
				Date.UTC(nextDate.getUTCFullYear(), nextDate.getUTCMonth() + 1, 0)
			).getUTCDate();
			nextDate.setUTCDate(Math.min(originalDay, daysInTargetMonth));
			return nextDate;
		}
		case 'YEARLY': {
			const originalMonth = nextDate.getUTCMonth();
			const originalDay = nextDate.getUTCDate();
			nextDate.setUTCDate(1);
			nextDate.setUTCFullYear(nextDate.getUTCFullYear() + 1);
			nextDate.setUTCMonth(originalMonth);
			const daysInTargetMonth = new Date(
				Date.UTC(nextDate.getUTCFullYear(), originalMonth + 1, 0)
			).getUTCDate();
			nextDate.setUTCDate(Math.min(originalDay, daysInTargetMonth));
			return nextDate;
		}
	}
}

export interface SubscriptionSummary {
	activeCount: number;
	subscriptionCount: number;
	monthlyEquivalentTotal: number;
	yearlyEquivalentTotal: number;
	upcomingSevenDays: RecurringTransactionEntity[];
}

/**
 * Merangkum beban biaya langganan & tagihan rutin (ekivalen bulanan dan tahunan)
 * serta daftar tagihan yang jatuh tempo dalam 7 hari ke depan.
 */
export function summarizeSubscriptions(
	items: RecurringTransactionEntity[],
	referenceDate: Date = new Date()
): SubscriptionSummary {
	const activeItems = items.filter((item) => item.isActive);
	const subscriptionItems = activeItems.filter((item) => item.isSubscription);

	const toMonthlyEquivalent = (amount: number, frequency: RecurrenceFrequencyEnum): number => {
		switch (frequency) {
			case 'DAILY':
				return amount * 30;
			case 'WEEKLY':
				return amount * 4.33;
			case 'MONTHLY':
				return amount;
			case 'YEARLY':
				return amount / 12;
		}
	};

	const monthlyEquivalentTotal = Math.round(
		subscriptionItems.reduce(
			(runningSum, item) => runningSum + toMonthlyEquivalent(item.amount, item.frequency),
			0
		)
	);

	const sevenDaysLaterMs = referenceDate.getTime() + 7 * 86_400_000;
	const upcomingSevenDays = activeItems
		.filter((item) => {
			const runMs = item.nextRunDate.getTime();
			return runMs >= referenceDate.getTime() - 86_400_000 && runMs <= sevenDaysLaterMs;
		})
		.sort((firstItem, secondItem) => firstItem.nextRunDate.getTime() - secondItem.nextRunDate.getTime());

	return {
		activeCount: activeItems.length,
		subscriptionCount: subscriptionItems.length,
		monthlyEquivalentTotal,
		yearlyEquivalentTotal: monthlyEquivalentTotal * 12,
		upcomingSevenDays
	};
}
