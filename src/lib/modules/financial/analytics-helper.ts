import {
	formatPeriodLabelIndonesian,
	getCurrentPeriodKey,
	getDaysInPeriod,
	getLocalDayOfMonth,
	getLocalPeriodKey,
	getPreviousPeriodKey,
	getRecentPeriodKeys,
	shiftPeriodKey
} from '#lib/utils/date';
import type {
	AccountEntity,
	AnalyticsAccountFlowItem,
	AnalyticsCategoryBreakdownItem,
	AnalyticsComparisonMode,
	AnalyticsDailyPoint,
	AnalyticsKpiComparison,
	AnalyticsMonthlyTrendPoint,
	AnalyticsTopDescriptionItem,
	AnalyticsTransferRouteItem,
	AnalyticsTypeBreakdownItem,
	BudgetAllocationEntity,
	BudgetCategoryEntity,
	BudgetPeriodEntity,
	MonthlyAnalyticsSummary,
	TransactionEntity,
	TransactionTypeEnum
} from './types';

export const ALL_TRANSACTION_TYPES: TransactionTypeEnum[] = [
	'INCOME',
	'EXPENSE',
	'TRANSFER',
	'DEBT_PAYMENT',
	'RECEIVABLE_DISBURSEMENT',
	'RECEIVABLE_PAYMENT'
];

export function computeKpiComparison(current: number, previous: number): AnalyticsKpiComparison {
	const deltaAmount = current - previous;
	const deltaPercent =
		previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null;
	return {
		current,
		previous,
		deltaAmount,
		deltaPercent
	};
}

export function computeSavingsRatePercent(income: number, expense: number): number {
	if (income <= 0) return 0;
	const surplus = income - expense;
	return Math.round((surplus / income) * 1000) / 10;
}

export interface PureAnalyticsInput {
	periodKey: string;
	selectedAccountId?: string;
	compareMode?: AnalyticsComparisonMode;
	trendMonths?: 6 | 12;
	referenceDate?: Date;
	transactions: TransactionEntity[];
	accounts: AccountEntity[];
	categories: BudgetCategoryEntity[];
	budgetPeriod: BudgetPeriodEntity | null;
	budgetAllocations: BudgetAllocationEntity[];
	savingsInterestByAccount?: Map<string, number>;
}

function matchesAccountScope(tx: TransactionEntity, selectedAccountId: string): boolean {
	if (!selectedAccountId || selectedAccountId === 'ALL') return true;
	return tx.accountId === selectedAccountId || tx.toAccountId === selectedAccountId;
}

/**
 * Pure TypeScript aggregation engine for MonthlyAnalyticsSummary.
 * Used by InMemoryFinancialAdapter and unit tests, ensuring consistent accounting rules.
 */
export function buildMonthlyAnalyticsFromEntities(
	input: PureAnalyticsInput
): MonthlyAnalyticsSummary {
	const {
		periodKey,
		selectedAccountId = 'ALL',
		compareMode = 'MOM',
		trendMonths = 6,
		referenceDate = new Date(),
		transactions,
		accounts,
		categories,
		budgetPeriod,
		budgetAllocations,
		savingsInterestByAccount = new Map<string, number>()
	} = input;

	const currentSystemPeriodKey = getCurrentPeriodKey(referenceDate);
	const isCurrentMonth = periodKey === currentSystemPeriodKey;
	const totalDaysInMonth = getDaysInPeriod(periodKey);
	const currentDayOfMonth = isCurrentMonth
		? Math.min(totalDaysInMonth, getLocalDayOfMonth(referenceDate))
		: totalDaysInMonth;

	const isMtdComparison = isCurrentMonth && compareMode === 'MOM';
	const previousPeriodKey = getPreviousPeriodKey(periodKey);
	const avg3PeriodKeys = [
		shiftPeriodKey(periodKey, -1),
		shiftPeriodKey(periodKey, -2),
		shiftPeriodKey(periodKey, -3)
	];

	const comparisonLabel =
		compareMode === 'AVG_3M'
			? 'vs Rata-rata 3 Bln'
			: isMtdComparison
				? `vs MTD ${formatPeriodLabelIndonesian(previousPeriodKey, true)} (tgl 1–${currentDayOfMonth})`
				: `vs ${formatPeriodLabelIndonesian(previousPeriodKey, true)}`;

	const categoryMap = new Map<string, BudgetCategoryEntity>();
	for (const cat of categories) {
		categoryMap.set(cat.id, cat);
	}

	const accountMap = new Map<string, AccountEntity>();
	for (const acc of accounts) {
		accountMap.set(acc.id, acc);
	}

	const allocationMap = new Map<string, number>();
	let totalBudgetAllocated = 0;
	for (const alloc of budgetAllocations) {
		allocationMap.set(alloc.categoryId, alloc.allocatedAmount);
		totalBudgetAllocated += alloc.allocatedAmount;
	}

	// Collect available periods from ALL transactions (scoped by account if selected)
	const availablePeriodSet = new Set<string>();
	const scopedTransactions: Array<{
		tx: TransactionEntity;
		txPeriodKey: string;
		txDay: number;
	}> = [];

	for (const tx of transactions) {
		if (!matchesAccountScope(tx, selectedAccountId)) continue;
		const txPeriodKey = getLocalPeriodKey(tx.transactionDate);
		const txDay = getLocalDayOfMonth(tx.transactionDate);
		availablePeriodSet.add(txPeriodKey);
		scopedTransactions.push({ tx, txPeriodKey, txDay });
	}

	const availablePeriods = Array.from(availablePeriodSet).sort((a, b) => b.localeCompare(a));

	// Partition transactions for selected period & comparison period(s)
	const selectedPeriodItems = scopedTransactions.filter((item) => item.txPeriodKey === periodKey);

	const comparisonItems =
		compareMode === 'MOM'
			? scopedTransactions.filter((item) => {
					if (item.txPeriodKey !== previousPeriodKey) return false;
					if (isMtdComparison) {
						return item.txDay <= currentDayOfMonth;
					}
					return true;
				})
			: scopedTransactions.filter((item) => avg3PeriodKeys.includes(item.txPeriodKey));

	const comparisonDivisor = compareMode === 'AVG_3M' ? 3 : 1;

	// Helper to sum by type
	const sumByType = (
		items: typeof scopedTransactions,
		divisor: number
	): Record<TransactionTypeEnum, { total: number; count: number }> => {
		const sums: Record<TransactionTypeEnum, { total: number; count: number }> = {
			INCOME: { total: 0, count: 0 },
			EXPENSE: { total: 0, count: 0 },
			TRANSFER: { total: 0, count: 0 },
			DEBT_PAYMENT: { total: 0, count: 0 },
			RECEIVABLE_DISBURSEMENT: { total: 0, count: 0 },
			RECEIVABLE_PAYMENT: { total: 0, count: 0 }
		};
		for (const { tx } of items) {
			sums[tx.type].total += tx.amount;
			sums[tx.type].count += 1;
		}
		if (divisor > 1) {
			for (const t of ALL_TRANSACTION_TYPES) {
				sums[t].total = Math.round(sums[t].total / divisor);
			}
		}
		return sums;
	};

	const currentTypeSums = sumByType(selectedPeriodItems, 1);
	const prevTypeSums = sumByType(comparisonItems, comparisonDivisor);

	const totalVolumeAllTypes = ALL_TRANSACTION_TYPES.reduce(
		(acc, t) => acc + currentTypeSums[t].total,
		0
	);

	const typeBreakdown: AnalyticsTypeBreakdownItem[] = ALL_TRANSACTION_TYPES.map((t) => {
		const curr = currentTypeSums[t];
		const prev = prevTypeSums[t].total;
		return {
			type: t,
			count: curr.count,
			totalAmount: curr.total,
			previousAmount: prev,
			deltaPercent: prev > 0 ? Math.round(((curr.total - prev) / prev) * 1000) / 10 : null,
			shareOfTotalVolume:
				totalVolumeAllTypes > 0 ? Math.round((curr.total / totalVolumeAllTypes) * 1000) / 10 : 0
		};
	});

	const currIncome = currentTypeSums.INCOME.total;
	const prevIncome = prevTypeSums.INCOME.total;
	const currExpense = currentTypeSums.EXPENSE.total;
	const prevExpense = prevTypeSums.EXPENSE.total;
	const currSurplus = currIncome - currExpense;
	const prevSurplus = prevIncome - prevExpense;

	const currCashInflow = currIncome + currentTypeSums.RECEIVABLE_PAYMENT.total;
	const prevCashInflow = prevIncome + prevTypeSums.RECEIVABLE_PAYMENT.total;
	const currCashOutflow =
		currExpense +
		currentTypeSums.DEBT_PAYMENT.total +
		currentTypeSums.RECEIVABLE_DISBURSEMENT.total;
	const prevCashOutflow =
		prevExpense + prevTypeSums.DEBT_PAYMENT.total + prevTypeSums.RECEIVABLE_DISBURSEMENT.total;
	const currNetCashflow = currCashInflow - currCashOutflow;
	const prevNetCashflow = prevCashInflow - prevCashOutflow;

	const debtAndReceivableVolume =
		currentTypeSums.DEBT_PAYMENT.total +
		currentTypeSums.RECEIVABLE_DISBURSEMENT.total +
		currentTypeSums.RECEIVABLE_PAYMENT.total;

	const projectedMonthlyIncome =
		isCurrentMonth && currentDayOfMonth > 0
			? Math.round((currIncome / currentDayOfMonth) * totalDaysInMonth)
			: null;
	const projectedMonthlyExpense =
		isCurrentMonth && currentDayOfMonth > 0
			? Math.round((currExpense / currentDayOfMonth) * totalDaysInMonth)
			: null;

	// Structure breakdowns & category aggregations
	let fixedAmount = 0;
	let variableAmount = 0;
	let uncategorizedIncomeAmount = 0;
	let mandatoryAmount = 0;
	let optionalAmount = 0;
	let uncategorizedExpenseAmount = 0;

	const currExpenseCatMap = new Map<string, { amount: number; count: number }>();
	const prevExpenseCatMap = new Map<string, number>();
	const currIncomeCatMap = new Map<string, { amount: number; count: number }>();
	const prevIncomeCatMap = new Map<string, number>();

	for (const { tx } of selectedPeriodItems) {
		const cat = tx.categoryId ? categoryMap.get(tx.categoryId) || tx.category : undefined;
		if (tx.type === 'INCOME') {
			if (cat?.incomeType === 'FIXED') fixedAmount += tx.amount;
			else if (cat?.incomeType === 'VARIABLE') variableAmount += tx.amount;
			else uncategorizedIncomeAmount += tx.amount;

			const key = tx.categoryId || '__UNCATEGORIZED_INCOME__';
			const entry = currIncomeCatMap.get(key) || { amount: 0, count: 0 };
			entry.amount += tx.amount;
			entry.count += 1;
			currIncomeCatMap.set(key, entry);
		} else if (tx.type === 'EXPENSE') {
			if (cat?.categoryType === 'MANDATORY') mandatoryAmount += tx.amount;
			else if (cat?.categoryType === 'OPTIONAL') optionalAmount += tx.amount;
			else uncategorizedExpenseAmount += tx.amount;

			const key = tx.categoryId || '__UNCATEGORIZED_EXPENSE__';
			const entry = currExpenseCatMap.get(key) || { amount: 0, count: 0 };
			entry.amount += tx.amount;
			entry.count += 1;
			currExpenseCatMap.set(key, entry);
		}
	}

	for (const { tx } of comparisonItems) {
		if (tx.type === 'INCOME') {
			const key = tx.categoryId || '__UNCATEGORIZED_INCOME__';
			prevIncomeCatMap.set(key, (prevIncomeCatMap.get(key) || 0) + tx.amount);
		} else if (tx.type === 'EXPENSE') {
			const key = tx.categoryId || '__UNCATEGORIZED_EXPENSE__';
			prevExpenseCatMap.set(key, (prevExpenseCatMap.get(key) || 0) + tx.amount);
		}
	}

	const buildCategoryList = (
		currMap: Map<string, { amount: number; count: number }>,
		prevMap: Map<string, number>,
		flowType: 'EXPENSE' | 'INCOME'
	): AnalyticsCategoryBreakdownItem[] => {
		const items: AnalyticsCategoryBreakdownItem[] = [];
		for (const [key, data] of currMap.entries()) {
			const isUncat = key.startsWith('__UNCATEGORIZED');
			const cat = isUncat ? undefined : categoryMap.get(key);
			const rawPrev = prevMap.get(key) || 0;
			const prevAmount = comparisonDivisor > 1 ? Math.round(rawPrev / comparisonDivisor) : rawPrev;
			items.push({
				categoryId: isUncat ? null : key,
				name: cat?.name || (flowType === 'EXPENSE' ? 'Pengeluaran Lainnya' : 'Pemasukan Lainnya'),
				flowType,
				categoryType: cat?.categoryType ?? null,
				incomeType: cat?.incomeType ?? null,
				iconName: cat?.iconName || 'category',
				colorHex: cat?.colorHex || '#8E8B96',
				amount: data.amount,
				transactionCount: data.count,
				previousAmount: prevAmount,
				deltaPercent:
					prevAmount > 0 ? Math.round(((data.amount - prevAmount) / prevAmount) * 1000) / 10 : null,
				allocatedAmount:
					flowType === 'EXPENSE' && !isUncat ? (allocationMap.get(key) ?? null) : null
			});
		}
		return items.sort((a, b) => b.amount - a.amount);
	};

	const expenseCategories = buildCategoryList(currExpenseCatMap, prevExpenseCatMap, 'EXPENSE');
	const incomeCategories = buildCategoryList(currIncomeCatMap, prevIncomeCatMap, 'INCOME');

	// Daily series (1..totalDaysInMonth)
	const dailySeries: AnalyticsDailyPoint[] = [];
	const prevMonthDailyExpenses = new Map<number, number>();
	for (const item of scopedTransactions) {
		if (item.txPeriodKey === previousPeriodKey && item.tx.type === 'EXPENSE') {
			prevMonthDailyExpenses.set(
				item.txDay,
				(prevMonthDailyExpenses.get(item.txDay) || 0) + item.tx.amount
			);
		}
	}

	const currentDailyBuckets = new Map<
		number,
		{
			income: number;
			expense: number;
			transfer: number;
			debtPayment: number;
			receivableDisbursement: number;
			receivablePayment: number;
		}
	>();
	for (const { tx, txDay } of selectedPeriodItems) {
		const bucket = currentDailyBuckets.get(txDay) || {
			income: 0,
			expense: 0,
			transfer: 0,
			debtPayment: 0,
			receivableDisbursement: 0,
			receivablePayment: 0
		};
		if (tx.type === 'INCOME') bucket.income += tx.amount;
		else if (tx.type === 'EXPENSE') bucket.expense += tx.amount;
		else if (tx.type === 'TRANSFER') bucket.transfer += tx.amount;
		else if (tx.type === 'DEBT_PAYMENT') bucket.debtPayment += tx.amount;
		else if (tx.type === 'RECEIVABLE_DISBURSEMENT') bucket.receivableDisbursement += tx.amount;
		else if (tx.type === 'RECEIVABLE_PAYMENT') bucket.receivablePayment += tx.amount;
		currentDailyBuckets.set(txDay, bucket);
	}

	let runningCurrCumExpense = 0;
	let runningPrevCumExpense = 0;
	const prevDaysCount = getDaysInPeriod(previousPeriodKey);

	for (let day = 1; day <= totalDaysInMonth; day++) {
		const bucket = currentDailyBuckets.get(day) || {
			income: 0,
			expense: 0,
			transfer: 0,
			debtPayment: 0,
			receivableDisbursement: 0,
			receivablePayment: 0
		};
		runningCurrCumExpense += bucket.expense;
		if (day <= prevDaysCount) {
			runningPrevCumExpense += prevMonthDailyExpenses.get(day) || 0;
		}

		dailySeries.push({
			day,
			income: bucket.income,
			expense: bucket.expense,
			transfer: bucket.transfer,
			debtPayment: bucket.debtPayment,
			receivableDisbursement: bucket.receivableDisbursement,
			receivablePayment: bucket.receivablePayment,
			cumulativeExpense: runningCurrCumExpense,
			comparisonCumulativeExpense: day <= prevDaysCount ? runningPrevCumExpense : null
		});
	}

	// Monthly trend (6 or 12 months ending at periodKey)
	const trendPeriodKeys = getRecentPeriodKeys(periodKey, trendMonths);
	const monthlyTrend: AnalyticsMonthlyTrendPoint[] = trendPeriodKeys.map((pk) => {
		const items = scopedTransactions.filter((it) => it.txPeriodKey === pk);
		const sums = sumByType(items, 1);
		const inc = sums.INCOME.total;
		const exp = sums.EXPENSE.total;
		const debtPay = sums.DEBT_PAYMENT.total;
		const recDisb = sums.RECEIVABLE_DISBURSEMENT.total;
		const recPay = sums.RECEIVABLE_PAYMENT.total;
		return {
			periodKey: pk,
			label: formatPeriodLabelIndonesian(pk, true),
			income: inc,
			expense: exp,
			operatingSurplus: inc - exp,
			transferVolume: sums.TRANSFER.total,
			debtPayment: debtPay,
			receivableDisbursement: recDisb,
			receivablePayment: recPay,
			netCashflow: inc + recPay - (exp + debtPay + recDisb),
			transactionCount: items.length
		};
	});

	// Account flows for selected period
	const accountFlowMap = new Map<string, AnalyticsAccountFlowItem>();
	for (const acc of accounts) {
		if (selectedAccountId !== 'ALL' && acc.id !== selectedAccountId) continue;
		accountFlowMap.set(acc.id, {
			accountId: acc.id,
			accountName: acc.name,
			accountType: acc.type,
			currentBalance: acc.balance,
			incomeInflow: 0,
			expenseOutflow: 0,
			transferIn: 0,
			transferOut: 0,
			debtPaymentOut: 0,
			receivableDisbursementOut: 0,
			receivablePaymentIn: 0,
			netFlowInPeriod: 0,
			savingsInterestEarned: savingsInterestByAccount.get(acc.id) || 0
		});
	}

	const transferRouteMap = new Map<string, AnalyticsTransferRouteItem>();
	const descriptionMap = new Map<string, AnalyticsTopDescriptionItem>();

	for (const { tx } of selectedPeriodItems) {
		const srcFlow = accountFlowMap.get(tx.accountId);
		if (srcFlow) {
			if (tx.type === 'INCOME') srcFlow.incomeInflow += tx.amount;
			else if (tx.type === 'EXPENSE') srcFlow.expenseOutflow += tx.amount;
			else if (tx.type === 'TRANSFER') srcFlow.transferOut += tx.amount;
			else if (tx.type === 'DEBT_PAYMENT') srcFlow.debtPaymentOut += tx.amount;
			else if (tx.type === 'RECEIVABLE_DISBURSEMENT')
				srcFlow.receivableDisbursementOut += tx.amount;
			else if (tx.type === 'RECEIVABLE_PAYMENT') srcFlow.receivablePaymentIn += tx.amount;
		}
		if (tx.type === 'TRANSFER' && tx.toAccountId) {
			const destFlow = accountFlowMap.get(tx.toAccountId);
			if (destFlow) {
				destFlow.transferIn += tx.amount;
			}
			const fromName = accountMap.get(tx.accountId)?.name || 'Rekening';
			const toName = accountMap.get(tx.toAccountId)?.name || 'Rekening';
			const routeKey = `${fromName}→${toName}`;
			const existingRoute = transferRouteMap.get(routeKey) || {
				fromAccountName: fromName,
				toAccountName: toName,
				count: 0,
				totalAmount: 0
			};
			existingRoute.count += 1;
			existingRoute.totalAmount += tx.amount;
			transferRouteMap.set(routeKey, existingRoute);
		}

		// Group descriptions (excluding transfers for clearer spending/activity insight, or include all)
		const normalizedDesc = tx.description.trim();
		const descKey = `${tx.type}::${normalizedDesc.toLowerCase()}`;
		const existingDesc = descriptionMap.get(descKey);
		const txDate = new Date(tx.transactionDate);
		if (existingDesc) {
			existingDesc.count += 1;
			existingDesc.totalAmount += tx.amount;
			if (txDate > existingDesc.lastDate) existingDesc.lastDate = txDate;
		} else {
			descriptionMap.set(descKey, {
				description: normalizedDesc,
				count: 1,
				totalAmount: tx.amount,
				lastDate: txDate,
				primaryType: tx.type
			});
		}
	}

	const accountFlows = Array.from(accountFlowMap.values()).map((flow) => ({
		...flow,
		netFlowInPeriod:
			flow.incomeInflow +
			flow.transferIn +
			flow.receivablePaymentIn -
			(flow.expenseOutflow +
				flow.transferOut +
				flow.debtPaymentOut +
				flow.receivableDisbursementOut)
	}));

	const transferRoutes = Array.from(transferRouteMap.values()).sort(
		(a, b) => b.totalAmount - a.totalAmount
	);

	const topExpenses = selectedPeriodItems
		.filter((item) => item.tx.type === 'EXPENSE')
		.map((item) => item.tx)
		.sort((a, b) => b.amount - a.amount)
		.slice(0, 5);

	const topDescriptions = Array.from(descriptionMap.values())
		.sort((a, b) => b.totalAmount - a.totalAmount)
		.slice(0, 8);

	return {
		periodInfo: {
			periodKey,
			periodLabel: formatPeriodLabelIndonesian(periodKey),
			isCurrentMonth,
			currentDayOfMonth,
			totalDaysInMonth,
			comparisonMode: compareMode,
			comparisonLabel,
			isMtdComparison
		},
		selectedAccountId,
		totalTransactionsCount: selectedPeriodItems.length,
		kpis: {
			income: computeKpiComparison(currIncome, prevIncome),
			expense: computeKpiComparison(currExpense, prevExpense),
			operatingSurplus: computeKpiComparison(currSurplus, prevSurplus),
			savingsRatePercent: computeSavingsRatePercent(currIncome, currExpense),
			totalCashInflow: computeKpiComparison(currCashInflow, prevCashInflow),
			totalCashOutflow: computeKpiComparison(currCashOutflow, prevCashOutflow),
			netCashflow: computeKpiComparison(currNetCashflow, prevNetCashflow),
			transferVolume: computeKpiComparison(
				currentTypeSums.TRANSFER.total,
				prevTypeSums.TRANSFER.total
			),
			debtAndReceivableVolume,
			projectedMonthlyIncome,
			projectedMonthlyExpense,
			totalBudgetAllocated
		},
		incomeStructure: {
			fixedAmount,
			variableAmount,
			uncategorizedAmount: uncategorizedIncomeAmount,
			targetIncomeFix: budgetPeriod?.targetIncomeFix ?? 0,
			targetIncomePot: budgetPeriod?.targetIncomePot ?? 0
		},
		expenseStructure: {
			mandatoryAmount,
			optionalAmount,
			uncategorizedAmount: uncategorizedExpenseAmount
		},
		typeBreakdown,
		expenseCategories,
		incomeCategories,
		dailySeries,
		monthlyTrend,
		accountFlows,
		transferRoutes,
		topExpenses,
		topDescriptions,
		availablePeriods
	};
}
