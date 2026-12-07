import { describe, expect, it } from 'bun:test';
import { computeNextRunDate, summarizeSubscriptions } from '#lib/modules/financial/recurring-helper';
import { computeGoalProjection } from '#lib/modules/financial/goals-helper';
import { evaluateBudgetAndDebtAlerts } from '#lib/modules/financial/notifications-helper';
import type {
	BudgetAllocationEntity,
	DebtRecordEntity,
	RecurringTransactionEntity
} from '#lib/modules/financial/types';

describe('Phase 2: Recurring Transactions & Subscription Summary', () => {
	it('computes nextRunDate accurately including end-of-month clamping', () => {
		const jan31 = new Date('2026-01-31T02:00:00.000Z');
		const nextMonth = computeNextRunDate(jan31, 'MONTHLY');
		expect(nextMonth.toISOString().slice(0, 10)).toBe('2026-02-28');

		const nextWeek = computeNextRunDate(jan31, 'WEEKLY');
		expect(nextWeek.toISOString().slice(0, 10)).toBe('2026-02-07');

		const nextYear = computeNextRunDate(new Date('2024-02-29T00:00:00.000Z'), 'YEARLY');
		expect(nextYear.toISOString().slice(0, 10)).toBe('2025-02-28');
	});

	it('summarizes monthly/yearly subscription costs and upcoming 7-day bills', () => {
		const refDate = new Date('2026-12-07T00:00:00.000Z');
		const now = new Date();
		const items: RecurringTransactionEntity[] = [
			{
				id: 'rec-1',
				accountId: 'acc-1',
				type: 'EXPENSE',
				amount: 186_000,
				description: 'Netflix Family',
				frequency: 'MONTHLY',
				nextRunDate: new Date('2026-12-10T00:00:00.000Z'),
				autoCreate: true,
				isSubscription: true,
				isActive: true,
				createdAt: now,
				updatedAt: now
			},
			{
				id: 'rec-2',
				accountId: 'acc-1',
				type: 'EXPENSE',
				amount: 1_200_000,
				description: 'Domain & Cloud Tahunan',
				frequency: 'YEARLY',
				nextRunDate: new Date('2026-12-25T00:00:00.000Z'),
				autoCreate: false,
				isSubscription: true,
				isActive: true,
				createdAt: now,
				updatedAt: now
			},
			{
				id: 'rec-3',
				accountId: 'acc-1',
				type: 'INCOME',
				amount: 10_000_000,
				description: 'Gaji Bulanan',
				frequency: 'MONTHLY',
				nextRunDate: new Date('2026-12-25T00:00:00.000Z'),
				autoCreate: true,
				isSubscription: false,
				isActive: true,
				createdAt: now,
				updatedAt: now
			}
		];

		const summary = summarizeSubscriptions(items, refDate);
		expect(summary.activeCount).toBe(3);
		expect(summary.subscriptionCount).toBe(2);
		expect(summary.monthlyEquivalentTotal).toBe(286_000); // 186k + 100k
		expect(summary.yearlyEquivalentTotal).toBe(286_000 * 12);
		expect(summary.upcomingSevenDays.map((item) => item.id)).toEqual(['rec-1']);
	});
});

describe('Phase 2: Savings Goals & Sinking Funds Projection', () => {
	it('computes progress percentage and recommended monthly contribution', () => {
		const refDate = new Date('2026-12-07T00:00:00.000Z');
		const projection = computeGoalProjection(
			{
				targetAmount: 12_000_000,
				currentAmount: 3_000_000,
				targetDate: new Date('2027-06-05T00:00:00.000Z') // ~6 months
			},
			refDate
		);

		expect(projection.progressPercent).toBe(25);
		expect(projection.remainingAmount).toBe(9_000_000);
		expect(projection.monthsRemaining).toBe(6);
		expect(projection.recommendedMonthlyContribution).toBe(1_500_000);
	});
});

describe('Phase 2: Proactive Budget & Debt Due-Date Alerts', () => {
	it('emits 85% warning, >100% over-budget alert, and <=3 day debt due alert with dedupeKeys', () => {
		const now = new Date('2026-12-07T00:00:00.000Z');
		const allocations: BudgetAllocationEntity[] = [
			{
				id: 'al-1',
				periodId: 'p-1',
				categoryId: 'cat-food',
				allocatedAmount: 1_000_000,
				spentAmount: 900_000,
				category: {
					id: 'cat-food',
					name: 'Makan',
					flowType: 'EXPENSE',
					categoryType: 'MANDATORY',
					iconName: 'restaurant',
					colorHex: '#C9A96A',
					createdAt: now,
					updatedAt: now
				},
				createdAt: now,
				updatedAt: now
			},
			{
				id: 'al-2',
				periodId: 'p-1',
				categoryId: 'cat-fun',
				allocatedAmount: 500_000,
				spentAmount: 650_000,
				category: {
					id: 'cat-fun',
					name: 'Hiburan',
					flowType: 'EXPENSE',
					categoryType: 'OPTIONAL',
					iconName: 'sports_esports',
					colorHex: '#7FB4E8',
					createdAt: now,
					updatedAt: now
				},
				createdAt: now,
				updatedAt: now
			}
		];

		const debts: DebtRecordEntity[] = [
			{
				id: 'debt-1',
				type: 'PAYABLE',
				creditorName: 'Cicilan Laptop',
				principalAmount: 6_000_000,
				remainingAmount: 2_000_000,
				dueDate: new Date('2026-12-09T00:00:00.000Z'), // H-2
				status: 'PARTIAL',
				createdAt: now,
				updatedAt: now
			}
		];

		const alerts = evaluateBudgetAndDebtAlerts('2026-12', allocations, debts, now);
		expect(alerts.length).toBe(3);
		expect(alerts.map((alertItem) => alertItem.type)).toEqual([
			'BUDGET_WARN_85',
			'BUDGET_OVER_100',
			'DEBT_DUE'
		]);
		expect(alerts[0].dedupeKey).toBe('budget-warn85:2026-12:cat-food');
	});
});
