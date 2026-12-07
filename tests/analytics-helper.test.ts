import { describe, expect, it } from 'bun:test';
import { buildMonthlyAnalyticsFromEntities } from '#lib/modules/financial/analytics-helper';
import { getLocalDayOfMonth, getLocalPeriodDateRange, getLocalPeriodKey } from '#lib/utils/date';
import type {
	AccountEntity,
	BudgetCategoryEntity,
	TransactionEntity
} from '#lib/modules/financial/types';

const now = new Date('2026-12-07T04:00:00Z');

const sampleAccounts: AccountEntity[] = [
	{
		id: 'acc-reg',
		name: 'BCA Utama',
		type: 'REGULAR',
		balance: 10_000_000,
		createdAt: now,
		updatedAt: now
	},
	{
		id: 'acc-sav',
		name: 'Tabungan Darurat',
		type: 'SAVINGS',
		balance: 5_000_000,
		interestRatePa: 3.0,
		createdAt: now,
		updatedAt: now
	}
];

const sampleCategories: BudgetCategoryEntity[] = [
	{
		id: 'cat-salary',
		name: 'Gaji',
		flowType: 'INCOME',
		categoryType: 'MANDATORY',
		incomeType: 'FIXED',
		iconName: 'payments',
		colorHex: '#6FCF97',
		createdAt: now,
		updatedAt: now
	},
	{
		id: 'cat-food',
		name: 'Makan',
		flowType: 'EXPENSE',
		categoryType: 'MANDATORY',
		iconName: 'restaurant',
		colorHex: '#C9A96A',
		createdAt: now,
		updatedAt: now
	},
	{
		id: 'cat-hobby',
		name: 'Hobi',
		flowType: 'EXPENSE',
		categoryType: 'OPTIONAL',
		iconName: 'sports_esports',
		colorHex: '#7FB4E8',
		createdAt: now,
		updatedAt: now
	}
];

describe('Timezone-aware period date utilities (WIB UTC+7)', () => {
	it('maps 2026-12-01 00:30 WIB (2026-11-30 17:30 UTC) to 2026-12 day 1', () => {
		const dec1EarlyWib = new Date('2026-11-30T17:30:00.000Z');
		expect(getLocalPeriodKey(dec1EarlyWib)).toBe('2026-12');
		expect(getLocalDayOfMonth(dec1EarlyWib)).toBe(1);
	});

	it('computes exact UTC bounds for WIB month', () => {
		const { startDateTime, endDateTime } = getLocalPeriodDateRange('2026-12');
		expect(startDateTime.toISOString()).toBe('2026-11-30T17:00:00.000Z');
		expect(endDateTime.toISOString()).toBe('2026-12-31T16:59:59.999Z');
	});
});

describe('buildMonthlyAnalyticsFromEntities', () => {
	const transactions: TransactionEntity[] = [
		// Current month (2026-12, ref date Dec 7): all 6 types
		{
			id: 'tx-1',
			accountId: 'acc-reg',
			categoryId: 'cat-salary',
			type: 'INCOME',
			amount: 10_000_000,
			transactionDate: new Date('2026-12-01T02:00:00Z'), // Dec 1 09:00 WIB
			description: 'Gaji Desember',
			createdAt: now,
			updatedAt: now
		},
		{
			id: 'tx-2',
			accountId: 'acc-reg',
			categoryId: 'cat-food',
			type: 'EXPENSE',
			amount: 1_500_000,
			transactionDate: new Date('2026-12-02T05:00:00Z'),
			description: 'Belanja Bulanan',
			createdAt: now,
			updatedAt: now
		},
		{
			id: 'tx-3',
			accountId: 'acc-reg',
			categoryId: 'cat-hobby',
			type: 'EXPENSE',
			amount: 500_000,
			transactionDate: new Date('2026-12-05T05:00:00Z'),
			description: 'Game',
			createdAt: now,
			updatedAt: now
		},
		{
			id: 'tx-4',
			accountId: 'acc-reg',
			toAccountId: 'acc-sav',
			type: 'TRANSFER',
			amount: 2_000_000,
			transactionDate: new Date('2026-12-03T05:00:00Z'),
			description: 'Sisihkan Tabungan',
			createdAt: now,
			updatedAt: now
		},
		{
			id: 'tx-5',
			accountId: 'acc-reg',
			debtRecordId: 'debt-1',
			type: 'DEBT_PAYMENT',
			amount: 1_000_000,
			transactionDate: new Date('2026-12-04T05:00:00Z'),
			description: 'Cicilan Laptop',
			createdAt: now,
			updatedAt: now
		},
		{
			id: 'tx-6',
			accountId: 'acc-reg',
			debtRecordId: 'rec-1',
			type: 'RECEIVABLE_DISBURSEMENT',
			amount: 600_000,
			transactionDate: new Date('2026-12-06T05:00:00Z'),
			description: 'Pinjaman Budi',
			createdAt: now,
			updatedAt: now
		},
		{
			id: 'tx-7',
			accountId: 'acc-reg',
			debtRecordId: 'rec-0',
			type: 'RECEIVABLE_PAYMENT',
			amount: 400_000,
			transactionDate: new Date('2026-12-06T08:00:00Z'),
			description: 'Pelunasan Rina',
			createdAt: now,
			updatedAt: now
		},
		// Previous month (2026-11): 1 inside MTD (Nov 3) and 1 outside MTD (Nov 25)
		{
			id: 'tx-prev-mtd',
			accountId: 'acc-reg',
			categoryId: 'cat-food',
			type: 'EXPENSE',
			amount: 1_000_000,
			transactionDate: new Date('2026-11-03T05:00:00Z'),
			description: 'Makan Nov Awal',
			createdAt: now,
			updatedAt: now
		},
		{
			id: 'tx-prev-late',
			accountId: 'acc-reg',
			categoryId: 'cat-food',
			type: 'EXPENSE',
			amount: 4_000_000,
			transactionDate: new Date('2026-11-25T05:00:00Z'),
			description: 'Makan Nov Akhir',
			createdAt: now,
			updatedAt: now
		}
	];

	it('separates operating cashflow, transfers, and debt/receivable cashflow accurately', () => {
		const result = buildMonthlyAnalyticsFromEntities({
			periodKey: '2026-12',
			referenceDate: new Date('2026-12-07T04:00:00Z'),
			transactions,
			accounts: sampleAccounts,
			categories: sampleCategories,
			budgetPeriod: null,
			budgetAllocations: []
		});

		// Operating: INCOME = 10M, EXPENSE = 2M (TRANSFER 2M & DEBT_PAYMENT 1M excluded from operating expense)
		expect(result.kpis.income.current).toBe(10_000_000);
		expect(result.kpis.expense.current).toBe(2_000_000);
		expect(result.kpis.operatingSurplus.current).toBe(8_000_000);
		expect(result.kpis.savingsRatePercent).toBe(80);

		// Total Cashflow: Inflow = 10M + 400k = 10.4M; Outflow = 2M + 1M + 600k = 3.6M -> Net = 6.8M
		expect(result.kpis.totalCashInflow.current).toBe(10_400_000);
		expect(result.kpis.totalCashOutflow.current).toBe(3_600_000);
		expect(result.kpis.netCashflow.current).toBe(6_800_000);
		expect(result.kpis.transferVolume.current).toBe(2_000_000);
		expect(result.kpis.debtAndReceivableVolume).toBe(2_000_000);

		// MTD alignment: Dec 7 should compare against Nov 1..7 (1M), NOT full Nov (5M)
		expect(result.periodInfo.isMtdComparison).toBe(true);
		expect(result.kpis.expense.previous).toBe(1_000_000);
		expect(result.kpis.expense.deltaPercent).toBe(100);

		// All 6 types present
		expect(result.typeBreakdown).toHaveLength(6);
		expect(result.transferRoutes).toHaveLength(1);
		expect(result.transferRoutes[0].fromAccountName).toBe('BCA Utama');
		expect(result.transferRoutes[0].toAccountName).toBe('Tabungan Darurat');

		// Structure: Mandatory 1.5M vs Optional 500k
		expect(result.expenseStructure.mandatoryAmount).toBe(1_500_000);
		expect(result.expenseStructure.optionalAmount).toBe(500_000);
		expect(result.incomeStructure.fixedAmount).toBe(10_000_000);
	});

	it('uses full-month comparison when viewing a past completed month', () => {
		const result = buildMonthlyAnalyticsFromEntities({
			periodKey: '2026-11',
			referenceDate: new Date('2026-12-07T04:00:00Z'),
			transactions,
			accounts: sampleAccounts,
			categories: sampleCategories,
			budgetPeriod: null,
			budgetAllocations: []
		});

		expect(result.periodInfo.isCurrentMonth).toBe(false);
		expect(result.periodInfo.isMtdComparison).toBe(false);
		expect(result.kpis.expense.current).toBe(5_000_000);
		expect(result.kpis.projectedMonthlyExpense).toBeNull();
	});

	it('tracks account-scoped transfers IN and OUT accurately', () => {
		const savingsResult = buildMonthlyAnalyticsFromEntities({
			periodKey: '2026-12',
			selectedAccountId: 'acc-sav',
			referenceDate: new Date('2026-12-07T04:00:00Z'),
			transactions,
			accounts: sampleAccounts,
			categories: sampleCategories,
			budgetPeriod: null,
			budgetAllocations: []
		});

		expect(savingsResult.totalTransactionsCount).toBe(1);
		expect(savingsResult.accountFlows[0].transferIn).toBe(2_000_000);
		expect(savingsResult.accountFlows[0].netFlowInPeriod).toBe(2_000_000);
	});
});
