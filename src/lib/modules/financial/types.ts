export type AccountTypeEnum = 'CASH' | 'REGULAR' | 'SAVINGS';
export type CategoryFlowTypeEnum = 'INCOME' | 'EXPENSE';
export type ExpenseCategoryTypeEnum = 'MANDATORY' | 'OPTIONAL';
export type IncomeCategoryTypeEnum = 'FIXED' | 'VARIABLE';
export type TransactionTypeEnum =
	| 'INCOME'
	| 'EXPENSE'
	| 'TRANSFER'
	| 'DEBT_PAYMENT'
	| 'RECEIVABLE_DISBURSEMENT'
	| 'RECEIVABLE_PAYMENT';
export type DebtTypeEnum = 'PAYABLE' | 'RECEIVABLE';
export type DebtStatusEnum = 'UNPAID' | 'PARTIAL' | 'PAID';

export interface AccountEntity {
	id: string;
	name: string;
	type: AccountTypeEnum;
	balance: number;
	accountNumber?: string | null;
	interestRatePa?: number | null;
	interestCategoryId?: string | null;
	interestCategory?: BudgetCategoryEntity | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface BudgetCategoryEntity {
	id: string;
	name: string;
	flowType: CategoryFlowTypeEnum;
	categoryType: ExpenseCategoryTypeEnum;
	incomeType?: IncomeCategoryTypeEnum | null;
	iconName: string;
	colorHex: string;
	isSystem?: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface BudgetPeriodEntity {
	id: string;
	periodKey: string; // Format: "YYYY-MM"
	targetIncomeFix: number;
	targetIncomePot: number;
	autoSweepAccountId?: string | null;
	notes?: string | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface BudgetAllocationEntity {
	id: string;
	periodId: string;
	categoryId: string;
	allocatedAmount: number;
	category?: BudgetCategoryEntity;
	spentAmount?: number;
	createdAt: Date;
	updatedAt: Date;
}

export interface TransactionEntity {
	id: string;
	accountId: string;
	toAccountId?: string | null;
	categoryId?: string | null;
	debtRecordId?: string | null;
	type: TransactionTypeEnum;
	amount: number;
	transactionDate: Date;
	description: string;
	receiptPath?: string | null;
	account?: AccountEntity;
	category?: BudgetCategoryEntity;
	createdAt: Date;
	updatedAt: Date;
}

export interface DebtRecordEntity {
	id: string;
	type: DebtTypeEnum;
	creditorName: string;
	principalAmount: number;
	remainingAmount: number;
	dueDate?: Date | null;
	status: DebtStatusEnum;
	notes?: string | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface DashboardMetricsSummary {
	netWorth: number;
	monthlyIncome: number;
	monthlyExpense: number;
	monthlySurplus: number;
	mainAccountBalance: number;
	totalSavings: number;
	savingsWeightedInterestRate: number;
	savingsAccountsCount: number;
	activeDebtsCount: number;
	totalRemainingDebt: number;
	activeReceivablesCount: number;
	totalRemainingReceivable: number;
	autoSweepTargetAccountName?: string | null;
	recentTransactions: TransactionEntity[];
	budgetAllocations: BudgetAllocationEntity[];
}

export type AnalyticsComparisonMode = 'MOM' | 'AVG_3M';

export interface AnalyticsPeriodInfo {
	periodKey: string;
	periodLabel: string;
	isCurrentMonth: boolean;
	currentDayOfMonth: number;
	totalDaysInMonth: number;
	comparisonMode: AnalyticsComparisonMode;
	comparisonLabel: string;
	isMtdComparison: boolean;
}

export interface AnalyticsKpiComparison {
	current: number;
	previous: number;
	deltaAmount: number;
	deltaPercent: number | null;
}

export interface AnalyticsTypeBreakdownItem {
	type: TransactionTypeEnum;
	count: number;
	totalAmount: number;
	previousAmount: number;
	deltaPercent: number | null;
	shareOfTotalVolume: number;
}

export interface AnalyticsCategoryBreakdownItem {
	categoryId: string | null;
	name: string;
	flowType: CategoryFlowTypeEnum;
	categoryType?: ExpenseCategoryTypeEnum | null;
	incomeType?: IncomeCategoryTypeEnum | null;
	iconName: string;
	colorHex: string;
	amount: number;
	transactionCount: number;
	previousAmount: number;
	deltaPercent: number | null;
	allocatedAmount: number | null;
}

export interface AnalyticsDailyPoint {
	day: number;
	income: number;
	expense: number;
	transfer: number;
	debtPayment: number;
	receivableDisbursement: number;
	receivablePayment: number;
	cumulativeExpense: number;
	comparisonCumulativeExpense: number | null;
}

export interface AnalyticsMonthlyTrendPoint {
	periodKey: string;
	label: string;
	income: number;
	expense: number;
	operatingSurplus: number;
	transferVolume: number;
	debtPayment: number;
	receivableDisbursement: number;
	receivablePayment: number;
	netCashflow: number;
	transactionCount: number;
}

export interface AnalyticsAccountFlowItem {
	accountId: string;
	accountName: string;
	accountType: AccountTypeEnum;
	currentBalance: number;
	incomeInflow: number;
	expenseOutflow: number;
	transferIn: number;
	transferOut: number;
	debtPaymentOut: number;
	receivableDisbursementOut: number;
	receivablePaymentIn: number;
	netFlowInPeriod: number;
	savingsInterestEarned: number;
}

export interface AnalyticsTransferRouteItem {
	fromAccountName: string;
	toAccountName: string;
	count: number;
	totalAmount: number;
}

export interface AnalyticsTopDescriptionItem {
	description: string;
	count: number;
	totalAmount: number;
	lastDate: Date;
	primaryType: TransactionTypeEnum;
}

export interface MonthlyAnalyticsSummary {
	periodInfo: AnalyticsPeriodInfo;
	selectedAccountId: string;
	totalTransactionsCount: number;
	kpis: {
		income: AnalyticsKpiComparison;
		expense: AnalyticsKpiComparison;
		operatingSurplus: AnalyticsKpiComparison;
		savingsRatePercent: number;
		totalCashInflow: AnalyticsKpiComparison;
		totalCashOutflow: AnalyticsKpiComparison;
		netCashflow: AnalyticsKpiComparison;
		transferVolume: AnalyticsKpiComparison;
		debtAndReceivableVolume: number;
		projectedMonthlyIncome: number | null;
		projectedMonthlyExpense: number | null;
		totalBudgetAllocated: number;
	};
	incomeStructure: {
		fixedAmount: number;
		variableAmount: number;
		uncategorizedAmount: number;
		targetIncomeFix: number;
		targetIncomePot: number;
	};
	expenseStructure: {
		mandatoryAmount: number;
		optionalAmount: number;
		uncategorizedAmount: number;
	};
	typeBreakdown: AnalyticsTypeBreakdownItem[];
	expenseCategories: AnalyticsCategoryBreakdownItem[];
	incomeCategories: AnalyticsCategoryBreakdownItem[];
	dailySeries: AnalyticsDailyPoint[];
	monthlyTrend: AnalyticsMonthlyTrendPoint[];
	accountFlows: AnalyticsAccountFlowItem[];
	transferRoutes: AnalyticsTransferRouteItem[];
	topExpenses: TransactionEntity[];
	topDescriptions: AnalyticsTopDescriptionItem[];
	availablePeriods: string[];
}
