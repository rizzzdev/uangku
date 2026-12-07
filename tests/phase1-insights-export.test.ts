import { describe, expect, it } from 'bun:test';
import {
	computeAutoSweepRemainder,
	computeEmergencyFundRunway,
	computeSafeToSpend
} from '#lib/modules/financial/insights-helper';
import { formatTransactionsToCsv, buildAccountBackupPayload } from '#lib/modules/reports/export-helper';
import { getCustomCyclePeriodDateRange, getCustomCyclePeriodKey } from '#lib/utils/date';
import type { TransactionEntity } from '#lib/modules/financial/types';

describe('Phase 1: Safe-to-Spend, Emergency Runway & Auto-Sweep Remainder', () => {
	it('computes Safe-to-Spend by subtracting remaining mandatory budget and due debts from operational cash', () => {
		const accounts = [
			{ type: 'CASH' as const, balance: 500_000 },
			{ type: 'REGULAR' as const, balance: 9_500_000 },
			{ type: 'SAVINGS' as const, balance: 20_000_000 } // tidak ikut operational cash
		];

		const allocations = [
			{
				allocatedAmount: 3_000_000,
				carryoverAmount: 0,
				spentAmount: 1_200_000,
				category: { categoryType: 'MANDATORY' }
			},
			{
				allocatedAmount: 1_000_000,
				carryoverAmount: 0,
				spentAmount: 200_000,
				category: { categoryType: 'OPTIONAL' } // opsional tidak mengurangi safe-to-spend wajib
			}
		];

		const debts = [
			{
				type: 'PAYABLE' as const,
				status: 'PARTIAL' as const,
				remainingAmount: 1_500_000,
				dueDate: new Date('2026-12-20T00:00:00Z')
			},
			{
				type: 'PAYABLE' as const,
				status: 'PAID' as const,
				remainingAmount: 0,
				dueDate: new Date('2026-12-10T00:00:00Z')
			},
			{
				type: 'RECEIVABLE' as const,
				status: 'UNPAID' as const,
				remainingAmount: 2_000_000,
				dueDate: new Date('2026-12-15T00:00:00Z')
			}
		];

		const result = computeSafeToSpend(
			accounts,
			allocations,
			debts,
			new Date('2026-12-31T16:59:59.999Z')
		);

		expect(result.operationalBalance).toBe(10_000_000);
		expect(result.remainingMandatoryBudget).toBe(1_800_000);
		expect(result.upcomingDebtDue).toBe(1_500_000);
		expect(result.safeToSpend).toBe(6_700_000);
	});

	it('computes Emergency Fund Runway months and 6-month target coverage', () => {
		const runway = computeEmergencyFundRunway(18_000_000, 4_000_000);
		expect(runway.runwayMonths).toBe(4.5);
		expect(runway.targetSixMonthsAmount).toBe(24_000_000);
		expect(runway.coveragePercent).toBe(75);
	});

	it('separates Auto-Sweep remainder vs Rollover unused allocations accurately', () => {
		const result = computeAutoSweepRemainder([
			{
				allocationId: 'a1',
				categoryName: 'Makan',
				allocatedAmount: 2_000_000,
				carryoverAmount: 0,
				spentAmount: 1_400_000,
				rolloverUnused: false
			},
			{
				allocationId: 'a2',
				categoryName: 'Servis Motor',
				allocatedAmount: 500_000,
				carryoverAmount: 200_000,
				spentAmount: 100_000,
				rolloverUnused: true
			},
			{
				allocationId: 'a3',
				categoryName: 'Jajan',
				allocatedAmount: 500_000,
				carryoverAmount: 0,
				spentAmount: 750_000, // overspent -> 0 sweep
				rolloverUnused: false
			}
		]);

		expect(result.totalSweepableAmount).toBe(600_000);
		expect(result.totalRolloverAmount).toBe(600_000);
		expect(result.sweptCategoriesCount).toBe(1);
	});
});

describe('Phase 1: Custom Payday Cycle Date Utilities', () => {
	it('maps 25 Nov 2026 WIB into cycle 2026-12 when cycleStartDay is 25', () => {
		const nov25Wib = new Date('2026-11-25T03:00:00.000Z'); // 10:00 WIB
		expect(getCustomCyclePeriodKey(nov25Wib, 25)).toBe('2026-12');

		const nov24Wib = new Date('2026-11-24T03:00:00.000Z');
		expect(getCustomCyclePeriodKey(nov24Wib, 25)).toBe('2026-11');
	});

	it('computes exact UTC bounds for custom cycle 2026-12 starting on day 25', () => {
		const { startDateTime, endDateTime } = getCustomCyclePeriodDateRange('2026-12', 25);
		// 25 Nov 2026 00:00 WIB = 24 Nov 2026 17:00 UTC
		expect(startDateTime.toISOString()).toBe('2026-11-24T17:00:00.000Z');
		// 24 Des 2026 23:59:59.999 WIB = 24 Des 2026 16:59:59.999 UTC
		expect(endDateTime.toISOString()).toBe('2026-12-24T16:59:59.999Z');
	});
});

describe('Phase 1: CSV & JSON Export Helpers', () => {
	it('formats transactions to RFC 4180 CSV with UTF-8 BOM and proper escaping', () => {
		const now = new Date('2026-12-07T04:00:00.000Z');
		const sampleTx: TransactionEntity[] = [
			{
				id: 'tx-1',
				accountId: 'acc-1',
				type: 'EXPENSE',
				amount: 45000,
				transactionDate: now,
				description: 'Nasi Goreng, "Spesial" Pedas',
				createdAt: now,
				updatedAt: now
			}
		];

		const csv = formatTransactionsToCsv(sampleTx);
		expect(csv.startsWith('\uFEFF')).toBe(true);
		expect(csv).toContain('Tanggal,Tipe,Nominal,Rekening');
		expect(csv).toContain('"Nasi Goreng, ""Spesial"" Pedas"');
	});

	it('builds complete JSON backup payload', () => {
		const backup = buildAccountBackupPayload({
			accounts: [],
			categories: [],
			budgetPeriods: [],
			transactions: [],
			debts: []
		});
		expect(backup.schemaVersion).toBe('2.0');
		expect(typeof backup.exportedAt).toBe('string');
		expect(Array.isArray(backup.transactions)).toBe(true);
	});
});
