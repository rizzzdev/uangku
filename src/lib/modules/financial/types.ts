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
