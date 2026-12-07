import type { FinancialDataPort } from './port';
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
import {
	createAccountSchema,
	updateAccountSchema,
	createBudgetAllocationSchema,
	createBudgetCategorySchema,
	createBudgetPeriodSchema,
	createDebtRecordSchema,
	updateDebtRecordSchema,
	createTransactionSchema,
	recordDebtPaymentSchema,
	updateBudgetCategorySchema,
	analyticsQueryFilterSchema
} from './validator';

export class FinancialService {
	private readonly financialPort: FinancialDataPort;

	constructor(financialPort: FinancialDataPort) {
		this.financialPort = financialPort;
	}

	// Account Operations
	async getAccounts(): Promise<AccountEntity[]> {
		return await this.financialPort.listAccounts();
	}

	async getAccountById(accountId: string): Promise<AccountEntity | null> {
		return await this.financialPort.getAccountById(accountId);
	}

	async createAccount(dto: CreateAccountDTO): Promise<AccountEntity> {
		const validatedData = createAccountSchema.parse(dto);
		return await this.financialPort.createAccount(validatedData);
	}

	async updateAccount(dto: UpdateAccountDTO): Promise<AccountEntity> {
		const validatedData = updateAccountSchema.parse(dto);
		return await this.financialPort.updateAccount(validatedData);
	}

	async deleteAccount(accountId: string): Promise<void> {
		await this.financialPort.deleteAccount(accountId);
	}

	// Category Operations
	async getBudgetCategories(flowType?: CategoryFlowTypeEnum): Promise<BudgetCategoryEntity[]> {
		return await this.financialPort.listBudgetCategories(flowType);
	}

	async getBudgetCategoryById(categoryId: string): Promise<BudgetCategoryEntity | null> {
		return await this.financialPort.getBudgetCategoryById(categoryId);
	}

	async createBudgetCategory(dto: CreateBudgetCategoryDTO): Promise<BudgetCategoryEntity> {
		const validatedData = createBudgetCategorySchema.parse(dto);
		return await this.financialPort.createBudgetCategory(validatedData);
	}

	async updateBudgetCategory(
		categoryId: string,
		dto: UpdateBudgetCategoryDTO
	): Promise<BudgetCategoryEntity> {
		const validatedData = updateBudgetCategorySchema.parse(dto);
		return await this.financialPort.updateBudgetCategory(categoryId, validatedData);
	}

	async deleteBudgetCategory(categoryId: string): Promise<void> {
		await this.financialPort.deleteBudgetCategory(categoryId);
	}

	// Budget Period & Allocation Operations
	async getBudgetPeriods(): Promise<BudgetPeriodEntity[]> {
		return await this.financialPort.listBudgetPeriods();
	}

	async getBudgetPeriodByKey(periodKey: string): Promise<BudgetPeriodEntity | null> {
		return await this.financialPort.getBudgetPeriodByKey(periodKey);
	}

	async createBudgetPeriod(dto: CreateBudgetPeriodDTO): Promise<BudgetPeriodEntity> {
		const validatedData = createBudgetPeriodSchema.parse(dto);
		return await this.financialPort.createBudgetPeriod(validatedData);
	}

	async copyBudgetFromPreviousPeriod(
		targetPeriodKey: string,
		sourcePeriodKey?: string
	): Promise<{
		createdPeriod: BudgetPeriodEntity;
		copiedAllocationsCount: number;
	}> {
		return await this.financialPort.copyBudgetFromPreviousPeriod(targetPeriodKey, sourcePeriodKey);
	}

	async getBudgetAllocations(periodId: string): Promise<BudgetAllocationEntity[]> {
		return await this.financialPort.listBudgetAllocations(periodId);
	}

	async setBudgetAllocation(dto: CreateBudgetAllocationDTO): Promise<BudgetAllocationEntity> {
		const validatedData = createBudgetAllocationSchema.parse(dto);
		return await this.financialPort.upsertBudgetAllocation(validatedData);
	}

	async deleteBudgetAllocation(allocationId: string): Promise<void> {
		await this.financialPort.deleteBudgetAllocation(allocationId);
	}

	// Transaction Operations
	async getTransactions(filter: TransactionFilterDTO): Promise<PaginatedResult<TransactionEntity>> {
		return await this.financialPort.listTransactions(filter);
	}

	async createTransaction(
		dto: CreateTransactionDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity> {
		const validatedData = createTransactionSchema.parse(dto);
		return await this.financialPort.createTransaction(validatedData, receiptPath);
	}

	async updateTransaction(
		transactionId: string,
		dto: CreateTransactionDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity> {
		const validatedData = createTransactionSchema.parse(dto);
		return await this.financialPort.updateTransaction(transactionId, validatedData, receiptPath);
	}

	async deleteTransaction(transactionId: string): Promise<void> {
		await this.financialPort.deleteTransaction(transactionId);
	}

	// Debt & Receivable Operations
	async getDebtRecords(type?: DebtTypeEnum): Promise<DebtRecordEntity[]> {
		return await this.financialPort.listDebtRecords(type);
	}

	async getDebtRecordById(debtId: string): Promise<DebtRecordEntity | null> {
		return await this.financialPort.getDebtRecordById(debtId);
	}

	async createDebtRecord(
		dto: CreateDebtRecordDTO,
		receiptPath?: string | null
	): Promise<DebtRecordEntity> {
		const validatedData = createDebtRecordSchema.parse(dto);
		return await this.financialPort.createDebtRecord(validatedData, receiptPath);
	}

	async updateDebtRecord(dto: UpdateDebtRecordDTO): Promise<DebtRecordEntity> {
		const validatedData = updateDebtRecordSchema.parse(dto);
		return await this.financialPort.updateDebtRecord(validatedData);
	}

	async recordDebtPayment(
		dto: RecordDebtPaymentDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity> {
		const validatedData = recordDebtPaymentSchema.parse(dto);
		return await this.financialPort.recordDebtPayment(validatedData, receiptPath);
	}

	async deleteDebtRecord(debtId: string): Promise<void> {
		await this.financialPort.deleteDebtRecord(debtId);
	}

	// Dashboard Aggregation
	async getDashboardMetrics(periodKey: string): Promise<DashboardMetricsSummary> {
		return await this.financialPort.getDashboardMetrics(periodKey);
	}

	// Monthly Transaction Analytics
	async getMonthlyAnalytics(filter: AnalyticsQueryFilterDTO): Promise<MonthlyAnalyticsSummary> {
		const validatedFilter = analyticsQueryFilterSchema.parse(filter);
		return await this.financialPort.getMonthlyAnalytics(validatedFilter);
	}
}
