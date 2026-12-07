import type {
	AccountEntity,
	BudgetAllocationEntity,
	BudgetCategoryEntity,
	BudgetPeriodEntity,
	CategoryFlowTypeEnum,
	DashboardMetricsSummary,
	DebtRecordEntity,
	DebtTypeEnum,
	MonthlyAnalyticsSummary,
	TransactionEntity
} from './types';
import type {
	AnalyticsQueryFilterDTO,
	CreateAccountDTO,
	UpdateAccountDTO,
	CreateBudgetAllocationDTO,
	CreateBudgetCategoryDTO,
	CreateBudgetPeriodDTO,
	CreateDebtRecordDTO,
	UpdateDebtRecordDTO,
	CreateTransactionDTO,
	PaginatedResult,
	RecordDebtPaymentDTO,
	TransactionFilterDTO,
	UpdateBudgetCategoryDTO
} from './dto';

export interface FinancialDataPort {
	// Accounts
	listAccounts(): Promise<AccountEntity[]>;
	getAccountById(accountId: string): Promise<AccountEntity | null>;
	createAccount(dto: CreateAccountDTO): Promise<AccountEntity>;
	updateAccount(dto: UpdateAccountDTO): Promise<AccountEntity>;
	deleteAccount(accountId: string): Promise<void>;

	// Budget Categories
	listBudgetCategories(flowType?: CategoryFlowTypeEnum): Promise<BudgetCategoryEntity[]>;
	getBudgetCategoryById(categoryId: string): Promise<BudgetCategoryEntity | null>;
	createBudgetCategory(dto: CreateBudgetCategoryDTO): Promise<BudgetCategoryEntity>;
	updateBudgetCategory(
		categoryId: string,
		dto: UpdateBudgetCategoryDTO
	): Promise<BudgetCategoryEntity>;
	deleteBudgetCategory(categoryId: string): Promise<void>;

	// Budget Periods & Allocations
	listBudgetPeriods(): Promise<BudgetPeriodEntity[]>;
	getBudgetPeriodByKey(periodKey: string): Promise<BudgetPeriodEntity | null>;
	createBudgetPeriod(dto: CreateBudgetPeriodDTO): Promise<BudgetPeriodEntity>;
	copyBudgetFromPreviousPeriod(
		targetPeriodKey: string,
		sourcePeriodKey?: string
	): Promise<{
		createdPeriod: BudgetPeriodEntity;
		copiedAllocationsCount: number;
	}>;
	listBudgetAllocations(periodId: string): Promise<BudgetAllocationEntity[]>;
	upsertBudgetAllocation(dto: CreateBudgetAllocationDTO): Promise<BudgetAllocationEntity>;
	deleteBudgetAllocation(allocationId: string): Promise<void>;

	// Transactions
	listTransactions(filter: TransactionFilterDTO): Promise<PaginatedResult<TransactionEntity>>;
	createTransaction(
		dto: CreateTransactionDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity>;
	updateTransaction(
		transactionId: string,
		dto: CreateTransactionDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity>;
	deleteTransaction(transactionId: string): Promise<void>;

	// Debts & Receivables
	listDebtRecords(type?: DebtTypeEnum): Promise<DebtRecordEntity[]>;
	getDebtRecordById(debtId: string): Promise<DebtRecordEntity | null>;
	createDebtRecord(
		dto: CreateDebtRecordDTO,
		receiptPath?: string | null
	): Promise<DebtRecordEntity>;
	updateDebtRecord(dto: UpdateDebtRecordDTO): Promise<DebtRecordEntity>;
	recordDebtPayment(
		dto: RecordDebtPaymentDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity>;
	deleteDebtRecord(debtId: string): Promise<void>;

	// Dashboard Aggregation
	getDashboardMetrics(periodKey: string): Promise<DashboardMetricsSummary>;

	// Monthly Transaction Analytics
	getMonthlyAnalytics(filter: AnalyticsQueryFilterDTO): Promise<MonthlyAnalyticsSummary>;
}
