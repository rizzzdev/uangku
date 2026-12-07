import type { AccountEntity, BudgetAllocationEntity, DebtRecordEntity } from './types';

export interface SafeToSpendResult {
	operationalBalance: number;
	remainingMandatoryBudget: number;
	upcomingDebtDue: number;
	safeToSpend: number;
}

export interface EmergencyRunwayResult {
	totalSavings: number;
	monthlyMandatoryBaseline: number;
	runwayMonths: number;
	targetSixMonthsAmount: number;
	coveragePercent: number;
}

export interface AutoSweepCalculationItem {
	allocationId: string;
	categoryName: string;
	allocatedAmount: number;
	carryoverAmount: number;
	spentAmount: number;
	rolloverUnused: boolean;
}

export interface AutoSweepCalculationResult {
	totalSweepableAmount: number;
	totalRolloverAmount: number;
	sweptCategoriesCount: number;
	rolloverAllocations: Array<{ categoryId?: string; amount: number }>;
}

/**
 * Menghitung nominal "Safe-to-Spend" (uang yang benar-benar aman dibelanjakan)
 * setelah menyisihkan sisa alokasi pos wajib dan utang yang jatuh tempo pada periode ini.
 */
export function computeSafeToSpend(
	accounts: Pick<AccountEntity, 'type' | 'balance'>[],
	allocations: Array<
		Pick<BudgetAllocationEntity, 'allocatedAmount' | 'spentAmount'> & {
			carryoverAmount?: number;
			category?: { categoryType?: string | null } | null;
		}
	>,
	debts: Pick<DebtRecordEntity, 'type' | 'status' | 'remainingAmount' | 'dueDate'>[],
	periodEndDate: Date
): SafeToSpendResult {
	const operationalBalance = accounts
		.filter((accountItem) => accountItem.type === 'CASH' || accountItem.type === 'REGULAR')
		.reduce((runningSum, accountItem) => runningSum + accountItem.balance, 0);

	const remainingMandatoryBudget = allocations
		.filter((allocationItem) => allocationItem.category?.categoryType === 'MANDATORY')
		.reduce((runningSum, allocationItem) => {
			const effectiveAllocated =
				allocationItem.allocatedAmount + (allocationItem.carryoverAmount ?? 0);
			const spent = allocationItem.spentAmount ?? 0;
			const remaining = Math.max(0, effectiveAllocated - spent);
			return runningSum + remaining;
		}, 0);

	const upcomingDebtDue = debts
		.filter(
			(debtItem) =>
				debtItem.type === 'PAYABLE' &&
				debtItem.status !== 'PAID' &&
				debtItem.dueDate !== null &&
				debtItem.dueDate !== undefined &&
				debtItem.dueDate.getTime() <= periodEndDate.getTime()
		)
		.reduce((runningSum, debtItem) => runningSum + debtItem.remainingAmount, 0);

	return {
		operationalBalance,
		remainingMandatoryBudget,
		upcomingDebtDue,
		safeToSpend: operationalBalance - remainingMandatoryBudget - upcomingDebtDue
	};
}

/**
 * Menghitung Runway Dana Darurat (berapa bulan pengeluaran wajib yang mampu ditanggung tabungan).
 */
export function computeEmergencyFundRunway(
	totalSavings: number,
	monthlyMandatoryBaseline: number
): EmergencyRunwayResult {
	const safeBaseline = Math.max(0, monthlyMandatoryBaseline);
	const safeSavings = Math.max(0, totalSavings);
	const targetSixMonthsAmount = safeBaseline * 6;
	const runwayMonths = safeBaseline > 0 ? Number((safeSavings / safeBaseline).toFixed(1)) : 0;
	const coveragePercent =
		targetSixMonthsAmount > 0
			? Math.min(100, Math.round((safeSavings / targetSixMonthsAmount) * 100))
			: 0;

	return {
		totalSavings: safeSavings,
		monthlyMandatoryBaseline: safeBaseline,
		runwayMonths,
		targetSixMonthsAmount,
		coveragePercent
	};
}

/**
 * Menghitung sisa kuota anggaran yang layak di-sweep ke rekening tabungan vs di-rollover ke bulan berikutnya.
 */
export function computeAutoSweepRemainder(
	items: AutoSweepCalculationItem[]
): AutoSweepCalculationResult {
	let totalSweepableAmount = 0;
	let totalRolloverAmount = 0;
	let sweptCategoriesCount = 0;
	const rolloverAllocations: Array<{ categoryId?: string; amount: number }> = [];

	for (const item of items) {
		const effectiveQuota = item.allocatedAmount + item.carryoverAmount;
		const unspent = Math.max(0, effectiveQuota - item.spentAmount);
		if (unspent <= 0) {
			continue;
		}
		if (item.rolloverUnused) {
			totalRolloverAmount += unspent;
			rolloverAllocations.push({ amount: unspent });
		} else {
			totalSweepableAmount += unspent;
			sweptCategoriesCount += 1;
		}
	}

	return {
		totalSweepableAmount: Math.round(totalSweepableAmount * 100) / 100,
		totalRolloverAmount: Math.round(totalRolloverAmount * 100) / 100,
		sweptCategoriesCount,
		rolloverAllocations
	};
}
