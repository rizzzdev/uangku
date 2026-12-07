import { getCurrentPeriodKey } from '#lib/utils/date';
import {
	computeEmergencyFundRunway,
	computeSafeToSpend
} from '#lib/modules/financial/insights-helper';
import type {
	FinancialDataPort,
	AccountEntity,
	BudgetCategoryEntity,
	BudgetPeriodEntity,
	BudgetAllocationEntity,
	TransactionEntity,
	DebtRecordEntity,
	DebtTypeEnum,
	TransactionTypeEnum,
	DashboardMetricsSummary,
	CreateAccountDTO,
	UpdateAccountDTO,
	CreateBudgetCategoryDTO,
	UpdateBudgetCategoryDTO,
	CreateBudgetPeriodDTO,
	CreateBudgetAllocationDTO,
	CreateTransactionDTO,
	CreateDebtRecordDTO,
	UpdateDebtRecordDTO,
	RecordDebtPaymentDTO,
	TransactionFilterDTO,
	CategoryFlowTypeEnum,
	PaginatedResult,
	AnalyticsQueryFilterDTO,
	MonthlyAnalyticsSummary
} from '#lib/modules/financial';
import { buildMonthlyAnalyticsFromEntities } from '#lib/modules/financial/analytics-helper';

export class InMemoryFinancialAdapter implements FinancialDataPort {
	private accounts: AccountEntity[] = [
		{
			id: 'account-regular-001',
			name: 'Rekening Operasional (BCA)',
			type: 'REGULAR',
			balance: 24580000,
			accountNumber: '8830192841',
			interestRatePa: null,
			createdAt: new Date('2026-11-01T08:00:00Z'),
			updatedAt: new Date('2026-11-23T10:00:00Z')
		},
		{
			id: 'account-savings-002',
			name: 'Tabungan Emas & Darurat',
			type: 'SAVINGS',
			balance: 12750000,
			accountNumber: '5510293812',
			interestRatePa: 2.5,
			createdAt: new Date('2026-11-01T08:00:00Z'),
			updatedAt: new Date('2026-11-23T10:00:00Z')
		},
		{
			id: 'account-cash-003',
			name: 'Dompet Kas Tunai',
			type: 'CASH',
			balance: 1850000,
			accountNumber: null,
			interestRatePa: null,
			createdAt: new Date('2026-11-01T08:00:00Z'),
			updatedAt: new Date('2026-11-23T10:00:00Z')
		}
	];

	private categories: BudgetCategoryEntity[] = [
		// Kategori Pengeluaran (Expense)
		{
			id: 'cat-makan',
			name: 'Makanan & Minum',
			flowType: 'EXPENSE',
			categoryType: 'MANDATORY',
			iconName: 'restaurant',
			colorHex: '#C9A96A',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-kost',
			name: 'Kost & Tempat Tinggal',
			flowType: 'EXPENSE',
			categoryType: 'MANDATORY',
			iconName: 'home',
			colorHex: '#7FB4E8',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-transport',
			name: 'Bensin & Transportasi',
			flowType: 'EXPENSE',
			categoryType: 'MANDATORY',
			iconName: 'directions_car',
			colorHex: '#6FCF97',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-listrik',
			name: 'Listrik & Utilitas',
			flowType: 'EXPENSE',
			categoryType: 'MANDATORY',
			iconName: 'receipt',
			colorHex: '#E8B47F',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-belanja',
			name: 'Belanja Pokok',
			flowType: 'EXPENSE',
			categoryType: 'MANDATORY',
			iconName: 'shopping_bag',
			colorHex: '#C79BE0',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-buku',
			name: 'Buku & Edukasi',
			flowType: 'EXPENSE',
			categoryType: 'OPTIONAL',
			iconName: 'school',
			colorHex: '#7FD0C9',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-hiburan',
			name: 'Hiburan & Streaming',
			flowType: 'EXPENSE',
			categoryType: 'OPTIONAL',
			iconName: 'sports_esports',
			colorHex: '#E07A7A',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-kopi',
			name: 'Jajan & Kopi',
			flowType: 'EXPENSE',
			categoryType: 'OPTIONAL',
			iconName: 'local_cafe',
			colorHex: '#D9A65C',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-donasi',
			name: 'Donasi & Sedekah',
			flowType: 'EXPENSE',
			categoryType: 'OPTIONAL',
			iconName: 'favorite',
			colorHex: '#A7B87F',
			createdAt: new Date(),
			updatedAt: new Date()
		},

		// Kategori Pemasukan (Income)
		{
			id: 'cat-inc-gaji',
			name: 'Gaji Pokok',
			flowType: 'INCOME',
			categoryType: 'MANDATORY',
			incomeType: 'FIXED',
			iconName: 'payments',
			colorHex: '#6FCF97',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-inc-freelance',
			name: 'Fee Freelance Project Web',
			flowType: 'INCOME',
			categoryType: 'OPTIONAL',
			incomeType: 'VARIABLE',
			iconName: 'terminal',
			colorHex: '#7FB4E8',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-inc-investasi',
			name: 'Dividen & Investasi',
			flowType: 'INCOME',
			categoryType: 'OPTIONAL',
			incomeType: 'VARIABLE',
			iconName: 'trending_up',
			colorHex: '#C9A96A',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-inc-bonus',
			name: 'Bonus & Insentif',
			flowType: 'INCOME',
			categoryType: 'OPTIONAL',
			incomeType: 'VARIABLE',
			iconName: 'card_giftcard',
			colorHex: '#E8B47F',
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'cat-inc-lainnya',
			name: 'Pendapatan Lain-lain',
			flowType: 'INCOME',
			categoryType: 'OPTIONAL',
			incomeType: 'VARIABLE',
			iconName: 'savings',
			colorHex: '#C79BE0',
			createdAt: new Date(),
			updatedAt: new Date()
		}
	];

	private budgetPeriods: BudgetPeriodEntity[] = [
		{
			id: 'period-2026-11',
			periodKey: '2026-11',
			targetIncomeFix: 12500000,
			targetIncomePot: 3500000,
			autoSweepAccountId: 'account-savings-002',
			notes: 'Anggaran bulan November 2026',
			createdAt: new Date('2026-11-01T00:00:00Z'),
			updatedAt: new Date('2026-11-01T00:00:00Z')
		}
	];

	private budgetAllocations: BudgetAllocationEntity[] = [
		{
			id: 'alloc-1',
			periodId: 'period-2026-11',
			categoryId: 'cat-makan',
			allocatedAmount: 3000000,
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'alloc-2',
			periodId: 'period-2026-11',
			categoryId: 'cat-kost',
			allocatedAmount: 2200000,
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'alloc-3',
			periodId: 'period-2026-11',
			categoryId: 'cat-transport',
			allocatedAmount: 1200000,
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'alloc-4',
			periodId: 'period-2026-11',
			categoryId: 'cat-listrik',
			allocatedAmount: 750000,
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'alloc-5',
			periodId: 'period-2026-11',
			categoryId: 'cat-belanja',
			allocatedAmount: 1500000,
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'alloc-6',
			periodId: 'period-2026-11',
			categoryId: 'cat-buku',
			allocatedAmount: 600000,
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'alloc-7',
			periodId: 'period-2026-11',
			categoryId: 'cat-hiburan',
			allocatedAmount: 800000,
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'alloc-8',
			periodId: 'period-2026-11',
			categoryId: 'cat-kopi',
			allocatedAmount: 500000,
			createdAt: new Date(),
			updatedAt: new Date()
		},
		{
			id: 'alloc-9',
			periodId: 'period-2026-11',
			categoryId: 'cat-donasi',
			allocatedAmount: 500000,
			createdAt: new Date(),
			updatedAt: new Date()
		}
	];

	private debts: DebtRecordEntity[] = [
		{
			id: 'debt-laptop-001',
			type: 'PAYABLE',
			creditorName: 'Cicilan Laptop Kantor (BCA)',
			principalAmount: 15000000,
			remainingAmount: 6250000,
			dueDate: new Date('2026-12-15T00:00:00Z'),
			status: 'PARTIAL',
			notes: 'Cicilan 10 bulan, sisa 5 bulan lagi',
			createdAt: new Date('2026-06-01T00:00:00Z'),
			updatedAt: new Date('2026-11-15T00:00:00Z')
		},
		{
			id: 'debt-personal-002',
			type: 'PAYABLE',
			creditorName: 'Dana Talangan Proyek (Rifki)',
			principalAmount: 2000000,
			remainingAmount: 2000000,
			dueDate: new Date('2026-11-30T00:00:00Z'),
			status: 'UNPAID',
			notes: 'Pinjaman jangka pendek untuk modal server',
			createdAt: new Date('2026-11-05T00:00:00Z'),
			updatedAt: new Date('2026-11-05T00:00:00Z')
		},
		{
			id: 'receivable-001',
			type: 'RECEIVABLE',
			creditorName: 'Budi Santoso (Rekan Tim)',
			principalAmount: 1500000,
			remainingAmount: 1000000,
			dueDate: new Date('2026-12-20T00:00:00Z'),
			status: 'PARTIAL',
			notes: 'Talangan biaya tiket perjalanan dinas',
			createdAt: new Date('2026-11-08T00:00:00Z'),
			updatedAt: new Date('2026-11-15T00:00:00Z')
		}
	];

	private transactions: TransactionEntity[] = [
		{
			id: 'tx-001',
			accountId: 'account-regular-001',
			categoryId: 'cat-inc-gaji',
			type: 'INCOME',
			amount: 12500000,
			transactionDate: new Date('2026-11-01T09:00:00Z'),
			description: 'Gaji Bulanan Software Engineer',
			createdAt: new Date('2026-11-01T09:00:00Z'),
			updatedAt: new Date('2026-11-01T09:00:00Z')
		},
		{
			id: 'tx-002',
			accountId: 'account-regular-001',
			categoryId: 'cat-kost',
			type: 'EXPENSE',
			amount: 2200000,
			transactionDate: new Date('2026-11-02T10:30:00Z'),
			description: 'Bayar Kost Bulanan',
			createdAt: new Date('2026-11-02T10:30:00Z'),
			updatedAt: new Date('2026-11-02T10:30:00Z')
		},
		{
			id: 'tx-003',
			accountId: 'account-regular-001',
			toAccountId: 'account-savings-002',
			type: 'TRANSFER',
			amount: 2000000,
			transactionDate: new Date('2026-11-03T11:00:00Z'),
			description: 'Tabungan Rutin Awal Bulan',
			createdAt: new Date('2026-11-03T11:00:00Z'),
			updatedAt: new Date('2026-11-03T11:00:00Z')
		},
		{
			id: 'tx-004',
			accountId: 'account-regular-001',
			categoryId: 'cat-listrik',
			type: 'EXPENSE',
			amount: 680000,
			transactionDate: new Date('2026-11-05T14:15:00Z'),
			description: 'Token Listrik & Tagihan WiFi',
			receiptPath: '/uploads/receipts/mock-receipt-listrik.webp',
			createdAt: new Date('2026-11-05T14:15:00Z'),
			updatedAt: new Date('2026-11-05T14:15:00Z')
		},
		{
			id: 'tx-005',
			accountId: 'account-regular-001',
			categoryId: 'cat-belanja',
			type: 'EXPENSE',
			amount: 850000,
			transactionDate: new Date('2026-11-08T16:00:00Z'),
			description: 'Belanja Bulanan Supermarket',
			receiptPath: '/uploads/receipts/mock-receipt-supermarket.webp',
			createdAt: new Date('2026-11-08T16:00:00Z'),
			updatedAt: new Date('2026-11-08T16:00:00Z')
		},
		{
			id: 'tx-006',
			accountId: 'account-regular-001',
			categoryId: 'cat-inc-freelance',
			type: 'INCOME',
			amount: 2500000,
			transactionDate: new Date('2026-11-12T13:00:00Z'),
			description: 'Fee Freelance Project Web',
			createdAt: new Date('2026-11-12T13:00:00Z'),
			updatedAt: new Date('2026-11-12T13:00:00Z')
		},
		{
			id: 'tx-007',
			accountId: 'account-regular-001',
			debtRecordId: 'debt-laptop-001',
			type: 'DEBT_PAYMENT',
			amount: 1250000,
			transactionDate: new Date('2026-11-15T09:30:00Z'),
			description: 'Cicilan Laptop Bulan ke-6',
			createdAt: new Date('2026-11-15T09:30:00Z'),
			updatedAt: new Date('2026-11-15T09:30:00Z')
		},
		{
			id: 'tx-008',
			accountId: 'account-cash-003',
			categoryId: 'cat-makan',
			type: 'EXPENSE',
			amount: 145000,
			transactionDate: new Date('2026-11-18T12:30:00Z'),
			description: 'Makan Siang Tim',
			createdAt: new Date('2026-11-18T12:30:00Z'),
			updatedAt: new Date('2026-11-18T12:30:00Z')
		},
		{
			id: 'tx-009',
			accountId: 'account-cash-003',
			categoryId: 'cat-kopi',
			type: 'EXPENSE',
			amount: 55000,
			transactionDate: new Date('2026-11-20T15:00:00Z'),
			description: 'Kopi & Snack Kerja',
			createdAt: new Date('2026-11-20T15:00:00Z'),
			updatedAt: new Date('2026-11-20T15:00:00Z')
		},
		{
			id: 'tx-010',
			accountId: 'account-regular-001',
			categoryId: 'cat-transport',
			type: 'EXPENSE',
			amount: 250000,
			transactionDate: new Date('2026-11-22T08:00:00Z'),
			description: 'Bensin & Saldo Tol',
			createdAt: new Date('2026-11-22T08:00:00Z'),
			updatedAt: new Date('2026-11-22T08:00:00Z')
		},
		{
			id: 'tx-011',
			accountId: 'account-regular-001',
			debtRecordId: 'receivable-001',
			type: 'RECEIVABLE_PAYMENT',
			amount: 500000,
			transactionDate: new Date('2026-11-15T11:00:00Z'),
			description: 'Penerimaan piutang dari Budi Santoso (Cicilan ke-1)',
			createdAt: new Date('2026-11-15T11:00:00Z'),
			updatedAt: new Date('2026-11-15T11:00:00Z')
		}
	];

	// Accounts
	async listAccounts(): Promise<AccountEntity[]> {
		return [...this.accounts];
	}

	async getAccountById(accountId: string): Promise<AccountEntity | null> {
		const foundAccount = this.accounts.find((acc) => acc.id === accountId);
		return foundAccount ? { ...foundAccount } : null;
	}

	async createAccount(dto: CreateAccountDTO): Promise<AccountEntity> {
		const newAccount: AccountEntity = {
			id: `account-${Date.now()}`,
			name: dto.name,
			type: dto.type,
			balance: dto.balance,
			accountNumber: dto.accountNumber || null,
			interestRatePa: dto.interestRatePa || null,
			createdAt: new Date(),
			updatedAt: new Date()
		};
		this.accounts.push(newAccount);
		return newAccount;
	}

	async updateAccount(dto: UpdateAccountDTO): Promise<AccountEntity> {
		const targetAccount = this.accounts.find((account) => account.id === dto.id);
		if (!targetAccount) {
			throw new Error(`Rekening dengan ID ${dto.id} tidak ditemukan.`);
		}
		targetAccount.name = dto.name;
		targetAccount.type = dto.type;
		targetAccount.accountNumber = dto.accountNumber || null;
		if (dto.balance !== undefined) {
			targetAccount.balance = dto.balance;
		}
		if (dto.interestRatePa !== undefined) {
			targetAccount.interestRatePa = dto.interestRatePa;
		}
		targetAccount.updatedAt = new Date();
		return { ...targetAccount };
	}

	async deleteAccount(accountId: string): Promise<void> {
		const relatedTransactions = this.transactions.filter(
			(tx) => tx.accountId === accountId || tx.toAccountId === accountId
		);
		if (relatedTransactions.length > 0) {
			throw new Error(
				`Rekening tidak dapat dihapus karena masih memiliki relasi dengan ${relatedTransactions.length} catatan transaksi mutasi. Hapus transaksi terkait terlebih dahulu.`
			);
		}

		this.accounts = this.accounts.filter((acc) => acc.id !== accountId);
	}

	// Budget Categories
	async listBudgetCategories(flowType?: CategoryFlowTypeEnum): Promise<BudgetCategoryEntity[]> {
		if (flowType) {
			return this.categories.filter((cat) => cat.flowType === flowType);
		}
		return [...this.categories];
	}

	async getBudgetCategoryById(categoryId: string): Promise<BudgetCategoryEntity | null> {
		const category = this.categories.find((c) => c.id === categoryId);
		return category ? { ...category } : null;
	}

	async createBudgetCategory(dto: CreateBudgetCategoryDTO): Promise<BudgetCategoryEntity> {
		const newCategory: BudgetCategoryEntity = {
			id: `cat-${Date.now()}`,
			name: dto.name,
			flowType: dto.flowType,
			categoryType: dto.categoryType || 'MANDATORY',
			incomeType: dto.incomeType || null,
			iconName: dto.iconName || 'category',
			colorHex: dto.colorHex || '#C9A96A',
			createdAt: new Date(),
			updatedAt: new Date()
		};
		this.categories.push(newCategory);
		return newCategory;
	}

	async updateBudgetCategory(
		categoryId: string,
		dto: UpdateBudgetCategoryDTO
	): Promise<BudgetCategoryEntity> {
		const categoryIndex = this.categories.findIndex((c) => c.id === categoryId);
		if (categoryIndex === -1) {
			throw new Error(`Kategori dengan ID ${categoryId} tidak ditemukan.`);
		}
		const updatedCategory: BudgetCategoryEntity = {
			...this.categories[categoryIndex],
			...dto,
			updatedAt: new Date()
		};
		this.categories[categoryIndex] = updatedCategory;
		return updatedCategory;
	}

	async deleteBudgetCategory(categoryId: string): Promise<void> {
		const relatedTransactions = this.transactions.filter((tx) => tx.categoryId === categoryId);
		if (relatedTransactions.length > 0) {
			throw new Error(
				`Kategori tidak dapat dihapus karena masih digunakan oleh ${relatedTransactions.length} catatan transaksi. Ubah atau hapus transaksi terkait terlebih dahulu.`
			);
		}

		const relatedAllocations = this.budgetAllocations.filter(
			(alloc) => alloc.categoryId === categoryId
		);
		if (relatedAllocations.length > 0) {
			throw new Error(
				`Kategori tidak dapat dihapus karena masih terdaftar dalam ${relatedAllocations.length} alokasi pos anggaran bulanan. Hapus alokasi anggaran terkait terlebih dahulu.`
			);
		}

		this.categories = this.categories.filter((c) => c.id !== categoryId);
	}

	// Budget Periods & Allocations
	async listBudgetPeriods(): Promise<BudgetPeriodEntity[]> {
		return [...this.budgetPeriods];
	}

	async getBudgetPeriodByKey(periodKey: string): Promise<BudgetPeriodEntity | null> {
		const foundPeriod = this.budgetPeriods.find((period) => period.periodKey === periodKey);
		return foundPeriod ? { ...foundPeriod } : null;
	}

	async createBudgetPeriod(dto: CreateBudgetPeriodDTO): Promise<BudgetPeriodEntity> {
		const existingIndex = this.budgetPeriods.findIndex(
			(period) => period.periodKey === dto.periodKey
		);
		if (existingIndex >= 0) {
			this.budgetPeriods[existingIndex].targetIncomeFix = dto.targetIncomeFix;
			this.budgetPeriods[existingIndex].targetIncomePot = dto.targetIncomePot;
			if (dto.autoSweepAccountId !== undefined) {
				this.budgetPeriods[existingIndex].autoSweepAccountId = dto.autoSweepAccountId || null;
			}
			this.budgetPeriods[existingIndex].notes = dto.notes || null;
			this.budgetPeriods[existingIndex].updatedAt = new Date();
			return this.budgetPeriods[existingIndex];
		}

		const newPeriod: BudgetPeriodEntity = {
			id: `period-${Date.now()}`,
			periodKey: dto.periodKey,
			targetIncomeFix: dto.targetIncomeFix,
			targetIncomePot: dto.targetIncomePot,
			autoSweepAccountId: dto.autoSweepAccountId || null,
			notes: dto.notes || null,
			createdAt: new Date(),
			updatedAt: new Date()
		};
		this.budgetPeriods.push(newPeriod);
		return newPeriod;
	}

	async copyBudgetFromPreviousPeriod(
		targetPeriodKey: string,
		sourcePeriodKeyParam?: string
	): Promise<{
		createdPeriod: BudgetPeriodEntity;
		copiedAllocationsCount: number;
	}> {
		const sourcePeriod = sourcePeriodKeyParam
			? this.budgetPeriods.find((period) => period.periodKey === sourcePeriodKeyParam)
			: this.budgetPeriods.find((period) => period.periodKey < targetPeriodKey) ||
				this.budgetPeriods[0];

		if (!sourcePeriod) {
			throw new Error('Tidak ada data anggaran periode sebelumnya yang dapat disalin.');
		}

		const sourceAllocations = this.budgetAllocations.filter(
			(allocation) => allocation.periodId === sourcePeriod.id
		);

		let targetPeriod = this.budgetPeriods.find((period) => period.periodKey === targetPeriodKey);
		if (!targetPeriod) {
			targetPeriod = {
				id: `period-${Date.now()}`,
				periodKey: targetPeriodKey,
				targetIncomeFix: sourcePeriod.targetIncomeFix,
				targetIncomePot: sourcePeriod.targetIncomePot,
				autoSweepAccountId: sourcePeriod.autoSweepAccountId,
				notes: `Disalin dari periode ${sourcePeriod.periodKey}`,
				createdAt: new Date(),
				updatedAt: new Date()
			};
			this.budgetPeriods.push(targetPeriod);
		}

		let totalCopiedAllocations = 0;
		for (const sourceAllocation of sourceAllocations) {
			const existingIndex = this.budgetAllocations.findIndex(
				(allocation) =>
					allocation.periodId === targetPeriod.id &&
					allocation.categoryId === sourceAllocation.categoryId
			);
			if (existingIndex >= 0) {
				this.budgetAllocations[existingIndex].allocatedAmount = sourceAllocation.allocatedAmount;
			} else {
				this.budgetAllocations.push({
					id: `alloc-${Date.now()}-${totalCopiedAllocations}`,
					periodId: targetPeriod.id,
					categoryId: sourceAllocation.categoryId,
					allocatedAmount: sourceAllocation.allocatedAmount,
					createdAt: new Date(),
					updatedAt: new Date()
				});
			}
			totalCopiedAllocations++;
		}

		return {
			createdPeriod: { ...targetPeriod },
			copiedAllocationsCount: totalCopiedAllocations
		};
	}

	async listBudgetAllocations(periodId: string): Promise<BudgetAllocationEntity[]> {
		const targetPeriod = this.budgetPeriods.find(
			(p) => p.id === periodId || p.periodKey === periodId
		);
		const resolvedPeriodId = targetPeriod ? targetPeriod.id : periodId;

		const allocationsForPeriod = this.budgetAllocations.filter(
			(a) => a.periodId === resolvedPeriodId
		);
		return allocationsForPeriod.map((allocation) => {
			const category = this.categories.find((c) => c.id === allocation.categoryId);
			const spent = this.transactions
				.filter((t) => t.categoryId === allocation.categoryId && t.type === 'EXPENSE')
				.reduce((sum, t) => sum + t.amount, 0);

			return {
				...allocation,
				category,
				spentAmount: spent
			};
		});
	}

	async upsertBudgetAllocation(dto: CreateBudgetAllocationDTO): Promise<BudgetAllocationEntity> {
		let period = this.budgetPeriods.find(
			(p) => p.id === dto.periodId || p.periodKey === dto.periodId
		);
		if (!period) {
			const periodKey = /^\d{4}-\d{2}$/.test(dto.periodId) ? dto.periodId : getCurrentPeriodKey();
			period = {
				id: `period-${periodKey}`,
				periodKey,
				targetIncomeFix: 0,
				targetIncomePot: 0,
				autoSweepAccountId: null,
				notes: null,
				createdAt: new Date(),
				updatedAt: new Date()
			};
			this.budgetPeriods.push(period);
		}

		const targetPeriodId = period.id;

		const existingIndex = this.budgetAllocations.findIndex(
			(a) => a.periodId === targetPeriodId && a.categoryId === dto.categoryId
		);

		if (existingIndex >= 0) {
			this.budgetAllocations[existingIndex].allocatedAmount = dto.allocatedAmount;
			this.budgetAllocations[existingIndex].updatedAt = new Date();
			return this.budgetAllocations[existingIndex];
		}

		const newAllocation: BudgetAllocationEntity = {
			id: `alloc-${Date.now()}`,
			periodId: targetPeriodId,
			categoryId: dto.categoryId,
			allocatedAmount: dto.allocatedAmount,
			createdAt: new Date(),
			updatedAt: new Date()
		};
		this.budgetAllocations.push(newAllocation);
		return newAllocation;
	}

	async deleteBudgetAllocation(allocationId: string): Promise<void> {
		const targetAllocation = this.budgetAllocations.find((a) => a.id === allocationId);
		if (!targetAllocation) {
			return;
		}

		const targetPeriod = this.budgetPeriods.find((p) => p.id === targetAllocation.periodId);
		const resolvedPeriodKey = targetPeriod ? targetPeriod.periodKey : targetAllocation.periodId;

		const relatedTransactions = this.transactions.filter(
			(tx) =>
				tx.categoryId === targetAllocation.categoryId &&
				tx.transactionDate.toISOString().slice(0, 7) === resolvedPeriodKey
		);

		if (relatedTransactions.length > 0) {
			throw new Error(
				`Alokasi pos anggaran tidak dapat dihapus karena sudah memiliki ${relatedTransactions.length} transaksi realisasi pengeluaran pada periode ini. Anda dapat mengatur kuotanya menjadi 0 jika tidak lagi digunakan.`
			);
		}

		this.budgetAllocations = this.budgetAllocations.filter((a) => a.id !== allocationId);
	}

	// Transactions
	async listTransactions(
		filter: TransactionFilterDTO
	): Promise<PaginatedResult<TransactionEntity>> {
		let results = [...this.transactions];

		if (filter.periodMonth) {
			results = results.filter((tx) => {
				const txIso = tx.transactionDate.toISOString().slice(0, 7);
				return txIso === filter.periodMonth;
			});
		}

		if (filter.type && filter.type !== 'ALL') {
			results = results.filter((tx) => tx.type === filter.type);
		}

		if (filter.categoryId && filter.categoryId !== 'ALL') {
			results = results.filter((tx) => tx.categoryId === filter.categoryId);
		}

		if (filter.accountId && filter.accountId !== 'ALL') {
			results = results.filter(
				(tx) => tx.accountId === filter.accountId || tx.toAccountId === filter.accountId
			);
		}

		if (filter.searchQuery && filter.searchQuery.trim()) {
			const queryLower = filter.searchQuery.trim().toLowerCase();
			results = results.filter((tx) => tx.description.toLowerCase().includes(queryLower));
		}

		// Sort descending by date
		results.sort((a, b) => b.transactionDate.getTime() - a.transactionDate.getTime());

		const totalRecords = results.length;
		const recordsPerPage = filter.limit || 20;
		const currentPage = filter.page || 1;
		const startIndex = (currentPage - 1) * recordsPerPage;
		const paginatedSlice = results.slice(startIndex, startIndex + recordsPerPage);

		// Populate relations
		const enrichedData = paginatedSlice.map((tx) => ({
			...tx,
			account: this.accounts.find((acc) => acc.id === tx.accountId),
			category: tx.categoryId ? this.categories.find((c) => c.id === tx.categoryId) : undefined
		}));

		return {
			data: enrichedData,
			totalRecords,
			currentPage,
			recordsPerPage
		};
	}

	private resolveDebtStatus(
		principalAmount: number,
		remainingAmount: number
	): 'UNPAID' | 'PARTIAL' | 'PAID' {
		if (remainingAmount <= 0) return 'PAID';
		if (remainingAmount < principalAmount) return 'PARTIAL';
		return 'UNPAID';
	}

	private applyInMemoryTransactionEffects(dto: CreateTransactionDTO): string | null {
		const sourceAccount = this.accounts.find((acc) => acc.id === dto.accountId);
		if (!sourceAccount) {
			throw new Error(`Rekening dengan ID ${dto.accountId} tidak ditemukan.`);
		}

		let resolvedDebtRecordId = dto.debtRecordId || null;

		if (dto.type === 'EXPENSE') {
			sourceAccount.balance -= dto.amount;
		} else if (dto.type === 'DEBT_PAYMENT') {
			if (!resolvedDebtRecordId) {
				throw new Error('Catatan utang wajib dipilih untuk pembayaran utang.');
			}
			const debt = this.debts.find((d) => d.id === resolvedDebtRecordId);
			if (!debt || debt.type !== 'PAYABLE') {
				throw new Error('Catatan utang yang dipilih tidak ditemukan.');
			}
			if (dto.amount > debt.remainingAmount) {
				throw new Error(
					`Nominal pembayaran tidak boleh melebihi sisa utang (Rp ${debt.remainingAmount.toLocaleString('id-ID')}).`
				);
			}
			sourceAccount.balance -= dto.amount;
			debt.remainingAmount = Math.max(0, debt.remainingAmount - dto.amount);
			debt.status = this.resolveDebtStatus(debt.principalAmount, debt.remainingAmount);
			debt.updatedAt = new Date();
		} else if (dto.type === 'RECEIVABLE_DISBURSEMENT') {
			sourceAccount.balance -= dto.amount;
			if (resolvedDebtRecordId) {
				const existingReceivable = this.debts.find((d) => d.id === resolvedDebtRecordId);
				if (!existingReceivable || existingReceivable.type !== 'RECEIVABLE') {
					throw new Error('Catatan piutang yang dipilih tidak ditemukan.');
				}
			} else {
				const borrowerName = dto.borrowerName?.trim();
				if (!borrowerName || borrowerName.length < 2) {
					throw new Error('Nama peminjam minimal 2 karakter.');
				}
				const newReceivable: DebtRecordEntity = {
					id: `receivable-${Date.now()}`,
					type: 'RECEIVABLE',
					creditorName: borrowerName,
					principalAmount: dto.amount,
					remainingAmount: dto.amount,
					dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
					status: 'UNPAID',
					notes: dto.description,
					createdAt: new Date(),
					updatedAt: new Date()
				};
				this.debts.push(newReceivable);
				resolvedDebtRecordId = newReceivable.id;
			}
		} else if (dto.type === 'RECEIVABLE_PAYMENT') {
			if (!resolvedDebtRecordId) {
				throw new Error('Catatan piutang wajib dipilih untuk penerimaan piutang.');
			}
			const receivable = this.debts.find((d) => d.id === resolvedDebtRecordId);
			if (!receivable || receivable.type !== 'RECEIVABLE') {
				throw new Error('Catatan piutang yang dipilih tidak ditemukan.');
			}
			if (dto.amount > receivable.remainingAmount) {
				throw new Error(
					`Nominal penerimaan tidak boleh melebihi sisa piutang (Rp ${receivable.remainingAmount.toLocaleString('id-ID')}).`
				);
			}
			sourceAccount.balance += dto.amount;
			receivable.remainingAmount = Math.max(0, receivable.remainingAmount - dto.amount);
			receivable.status = this.resolveDebtStatus(
				receivable.principalAmount,
				receivable.remainingAmount
			);
			receivable.updatedAt = new Date();
		} else if (dto.type === 'INCOME') {
			sourceAccount.balance += dto.amount;
		} else if (dto.type === 'TRANSFER') {
			if (!dto.toAccountId) {
				throw new Error('Rekening tujuan transfer wajib diisi.');
			}
			if (dto.toAccountId === dto.accountId) {
				throw new Error('Rekening asal dan tujuan tidak boleh sama.');
			}
			const targetAccount = this.accounts.find((acc) => acc.id === dto.toAccountId);
			if (!targetAccount) {
				throw new Error(`Rekening tujuan ${dto.toAccountId} tidak ditemukan.`);
			}
			sourceAccount.balance -= dto.amount;
			targetAccount.balance += dto.amount;
		}

		return resolvedDebtRecordId;
	}

	private rollbackInMemoryTransactionEffects(
		targetTransaction: TransactionEntity,
		options: { preserveLinkedReceivable?: boolean } = {}
	): void {
		const previousSourceAccount = this.accounts.find(
			(item) => item.id === targetTransaction.accountId
		);

		if (previousSourceAccount) {
			if (targetTransaction.type === 'EXPENSE' || targetTransaction.type === 'DEBT_PAYMENT') {
				previousSourceAccount.balance += targetTransaction.amount;
			} else if (targetTransaction.type === 'RECEIVABLE_PAYMENT') {
				previousSourceAccount.balance -= targetTransaction.amount;
			} else if (targetTransaction.type === 'RECEIVABLE_DISBURSEMENT') {
				previousSourceAccount.balance += targetTransaction.amount;
			} else if (targetTransaction.type === 'INCOME') {
				previousSourceAccount.balance -= targetTransaction.amount;
			} else if (targetTransaction.type === 'TRANSFER' && targetTransaction.toAccountId) {
				const previousTargetAccount = this.accounts.find(
					(item) => item.id === targetTransaction.toAccountId
				);
				previousSourceAccount.balance += targetTransaction.amount;
				if (previousTargetAccount) {
					previousTargetAccount.balance -= targetTransaction.amount;
				}
			}
		}

		if (
			(targetTransaction.type === 'DEBT_PAYMENT' ||
				targetTransaction.type === 'RECEIVABLE_PAYMENT') &&
			targetTransaction.debtRecordId
		) {
			const associatedRecord = this.debts.find(
				(item) => item.id === targetTransaction.debtRecordId
			);
			if (associatedRecord) {
				associatedRecord.remainingAmount = Math.min(
					associatedRecord.principalAmount,
					associatedRecord.remainingAmount + targetTransaction.amount
				);
				associatedRecord.status = this.resolveDebtStatus(
					associatedRecord.principalAmount,
					associatedRecord.remainingAmount
				);
				associatedRecord.updatedAt = new Date();
			}
		} else if (
			targetTransaction.type === 'RECEIVABLE_DISBURSEMENT' &&
			!options.preserveLinkedReceivable &&
			targetTransaction.debtRecordId
		) {
			const associatedReceivable = this.debts.find(
				(item) => item.id === targetTransaction.debtRecordId
			);
			if (associatedReceivable) {
				const hasPayments =
					this.transactions.some(
						(tx) => tx.debtRecordId === associatedReceivable.id && tx.id !== targetTransaction.id
					) || associatedReceivable.remainingAmount < associatedReceivable.principalAmount;
				if (hasPayments) {
					throw new Error(
						'Transaksi pemberian piutang tidak dapat diubah atau dihapus karena sudah ada penerimaan pembayaran pada piutang terkait.'
					);
				}
				this.debts = this.debts.filter((item) => item.id !== associatedReceivable.id);
			}
		}
	}

	async createTransaction(
		dto: CreateTransactionDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity> {
		const resolvedDebtRecordId = this.applyInMemoryTransactionEffects(dto);

		const newTransaction: TransactionEntity = {
			id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
			accountId: dto.accountId,
			toAccountId: dto.toAccountId || null,
			categoryId: dto.categoryId || null,
			debtRecordId: resolvedDebtRecordId,
			type: dto.type,
			amount: dto.amount,
			transactionDate: new Date(dto.transactionDate),
			description: dto.description,
			receiptPath: receiptPath || null,
			createdAt: new Date(),
			updatedAt: new Date()
		};

		this.transactions.push(newTransaction);
		return newTransaction;
	}

	async updateTransaction(
		transactionId: string,
		dto: CreateTransactionDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity> {
		const targetTransaction = this.transactions.find((item) => item.id === transactionId);
		if (!targetTransaction) {
			throw new Error(`Transaksi dengan ID ${transactionId} tidak ditemukan.`);
		}

		const isUpdatingSameReceivableDisbursement =
			targetTransaction.type === 'RECEIVABLE_DISBURSEMENT' &&
			dto.type === 'RECEIVABLE_DISBURSEMENT' &&
			Boolean(targetTransaction.debtRecordId);

		// 1. Rollback previous financial side effects
		this.rollbackInMemoryTransactionEffects(targetTransaction, {
			preserveLinkedReceivable: isUpdatingSameReceivableDisbursement
		});

		// 2. Apply new transaction side effects
		let resolvedDebtRecordId: string | null;
		if (isUpdatingSameReceivableDisbursement && targetTransaction.debtRecordId) {
			const sourceAccount = this.accounts.find((item) => item.id === dto.accountId);
			if (!sourceAccount) {
				throw new Error(`Rekening dengan ID ${dto.accountId} tidak ditemukan.`);
			}
			const linkedReceivable = this.debts.find(
				(item) => item.id === targetTransaction.debtRecordId
			);
			if (linkedReceivable) {
				const collectedAmount = Math.max(
					0,
					linkedReceivable.principalAmount - linkedReceivable.remainingAmount
				);
				if (dto.amount < collectedAmount) {
					throw new Error(
						`Nominal piutang tidak boleh lebih kecil dari total yang sudah tertagih (Rp ${collectedAmount.toLocaleString('id-ID')}).`
					);
				}
				if (dto.borrowerName?.trim()) {
					linkedReceivable.creditorName = dto.borrowerName.trim();
				}
				if (dto.dueDate !== undefined) {
					linkedReceivable.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
				}
				linkedReceivable.principalAmount = dto.amount;
				linkedReceivable.remainingAmount = dto.amount - collectedAmount;
				linkedReceivable.status = this.resolveDebtStatus(
					linkedReceivable.principalAmount,
					linkedReceivable.remainingAmount
				);
				linkedReceivable.updatedAt = new Date();
			}
			sourceAccount.balance -= dto.amount;
			resolvedDebtRecordId = targetTransaction.debtRecordId;
		} else {
			resolvedDebtRecordId = this.applyInMemoryTransactionEffects(dto);
		}

		targetTransaction.accountId = dto.accountId;
		targetTransaction.toAccountId = dto.toAccountId || null;
		targetTransaction.categoryId = dto.categoryId || null;
		targetTransaction.debtRecordId = resolvedDebtRecordId;
		targetTransaction.type = dto.type;
		targetTransaction.amount = dto.amount;
		targetTransaction.transactionDate = new Date(dto.transactionDate);
		targetTransaction.description = dto.description;
		if (receiptPath !== undefined) {
			targetTransaction.receiptPath = receiptPath;
		}
		targetTransaction.updatedAt = new Date();

		return {
			...targetTransaction,
			account: this.accounts.find((item) => item.id === targetTransaction.accountId),
			category: targetTransaction.categoryId
				? this.categories.find((item) => item.id === targetTransaction.categoryId)
				: undefined
		};
	}

	async deleteTransaction(transactionId: string): Promise<void> {
		const targetTx = this.transactions.find((tx) => tx.id === transactionId);
		if (!targetTx) {
			return;
		}

		this.rollbackInMemoryTransactionEffects(targetTx);
		this.transactions = this.transactions.filter((tx) => tx.id !== transactionId);
	}

	// Debts & Receivables
	async listDebtRecords(type?: DebtTypeEnum): Promise<DebtRecordEntity[]> {
		if (type) {
			return this.debts.filter((item) => item.type === type);
		}
		return [...this.debts];
	}

	async getDebtRecordById(debtId: string): Promise<DebtRecordEntity | null> {
		const debt = this.debts.find((d) => d.id === debtId);
		return debt ? { ...debt } : null;
	}

	async createDebtRecord(
		dto: CreateDebtRecordDTO,
		receiptPath?: string | null
	): Promise<DebtRecordEntity> {
		const resolvedType: DebtTypeEnum = dto.type || 'PAYABLE';
		const newDebt: DebtRecordEntity = {
			id: `${resolvedType === 'RECEIVABLE' ? 'receivable' : 'debt'}-${Date.now()}`,
			type: resolvedType,
			creditorName: dto.creditorName,
			principalAmount: dto.principalAmount,
			remainingAmount: dto.remainingAmount,
			dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
			status: this.resolveDebtStatus(dto.principalAmount, dto.remainingAmount),
			notes: dto.notes || null,
			createdAt: new Date(),
			updatedAt: new Date()
		};

		if (resolvedType === 'RECEIVABLE' && dto.recordAsTransaction && dto.accountId) {
			const sourceAccount = this.accounts.find((acc) => acc.id === dto.accountId);
			if (!sourceAccount) {
				throw new Error(`Rekening dengan ID ${dto.accountId} tidak ditemukan.`);
			}
			sourceAccount.balance -= dto.principalAmount;
			this.debts.push(newDebt);
			this.transactions.push({
				id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
				accountId: sourceAccount.id,
				debtRecordId: newDebt.id,
				type: 'RECEIVABLE_DISBURSEMENT',
				amount: dto.principalAmount,
				transactionDate: new Date(dto.transactionDate || new Date().toISOString().slice(0, 10)),
				description: `Pemberian piutang kepada ${dto.creditorName}${dto.notes ? ` (${dto.notes})` : ''}`,
				receiptPath: receiptPath || null,
				createdAt: new Date(),
				updatedAt: new Date()
			});
			return newDebt;
		}

		this.debts.push(newDebt);
		return newDebt;
	}

	async recordDebtPayment(
		dto: RecordDebtPaymentDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity> {
		const debt = this.debts.find((d) => d.id === dto.debtRecordId);
		if (!debt) {
			throw new Error(`Catatan utang/piutang dengan ID ${dto.debtRecordId} tidak ditemukan.`);
		}

		const isReceivable = debt.type === 'RECEIVABLE';
		const descriptionPrefix = isReceivable
			? `Penerimaan piutang dari ${debt.creditorName}`
			: `Cicilan utang kepada ${debt.creditorName}`;

		return await this.createTransaction(
			{
				type: isReceivable ? 'RECEIVABLE_PAYMENT' : 'DEBT_PAYMENT',
				amount: dto.paymentAmount,
				accountId: dto.accountId,
				debtRecordId: debt.id,
				transactionDate: dto.paymentDate,
				description: `${descriptionPrefix}${dto.notes ? ` (${dto.notes})` : ''}`
			},
			receiptPath
		);
	}

	async updateDebtRecord(dto: UpdateDebtRecordDTO): Promise<DebtRecordEntity> {
		const targetDebt = this.debts.find((debt) => debt.id === dto.id);
		if (!targetDebt) {
			throw new Error(`Catatan utang/piutang dengan ID ${dto.id} tidak ditemukan.`);
		}
		targetDebt.creditorName = dto.creditorName;
		targetDebt.principalAmount = dto.principalAmount;
		targetDebt.remainingAmount = dto.remainingAmount;
		targetDebt.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
		targetDebt.notes = dto.notes || null;
		targetDebt.status = this.resolveDebtStatus(dto.principalAmount, dto.remainingAmount);
		targetDebt.updatedAt = new Date();
		return { ...targetDebt };
	}

	async deleteDebtRecord(debtId: string): Promise<void> {
		const targetDebt = this.debts.find((debtItem) => debtItem.id === debtId);
		if (!targetDebt) {
			return;
		}

		const labelNoun = targetDebt.type === 'RECEIVABLE' ? 'piutang' : 'utang';
		const relatedPayments = this.transactions.filter(
			(transactionItem) => transactionItem.debtRecordId === debtId
		);
		if (relatedPayments.length > 0) {
			throw new Error(
				`Catatan ${labelNoun} tidak dapat dihapus karena sudah memiliki ${relatedPayments.length} riwayat transaksi terkait. Hapus transaksi terkait terlebih dahulu.`
			);
		}

		if (targetDebt.remainingAmount < targetDebt.principalAmount) {
			throw new Error(
				`Catatan ${labelNoun} tidak dapat dihapus karena sudah ada pembayaran yang tercatat pada catatan ini.`
			);
		}

		this.debts = this.debts.filter((d) => d.id !== debtId);
	}

	// Dashboard Aggregation
	async getDashboardMetrics(periodKey: string): Promise<DashboardMetricsSummary> {
		const netWorth = this.accounts.reduce((sum, acc) => sum + acc.balance, 0);
		const mainAccount = this.accounts.find((acc) => acc.type === 'REGULAR') || this.accounts[0];
		const totalSavings = this.accounts
			.filter((acc) => acc.type === 'SAVINGS')
			.reduce((sum, acc) => sum + acc.balance, 0);

		const monthlyTransactions = this.transactions.filter(
			(tx) => tx.transactionDate.toISOString().slice(0, 7) === periodKey
		);

		const monthlyIncome = monthlyTransactions
			.filter((tx) => tx.type === 'INCOME')
			.reduce((sum, tx) => sum + tx.amount, 0);

		const monthlyExpense = monthlyTransactions
			.filter((tx) => tx.type === 'EXPENSE' || tx.type === 'DEBT_PAYMENT')
			.reduce((sum, tx) => sum + tx.amount, 0);

		const activeDebts = this.debts.filter((d) => d.type === 'PAYABLE' && d.status !== 'PAID');
		const totalRemainingDebt = activeDebts.reduce((sum, d) => sum + d.remainingAmount, 0);

		const activeReceivables = this.debts.filter(
			(d) => d.type === 'RECEIVABLE' && d.status !== 'PAID'
		);
		const totalRemainingReceivable = activeReceivables.reduce(
			(sum, d) => sum + d.remainingAmount,
			0
		);

		const recentTransactions = [...this.transactions]
			.sort((a, b) => b.transactionDate.getTime() - a.transactionDate.getTime())
			.slice(0, 6)
			.map((tx) => ({
				...tx,
				account: this.accounts.find((acc) => acc.id === tx.accountId),
				category: tx.categoryId ? this.categories.find((c) => c.id === tx.categoryId) : undefined
			}));

		const allocations = await this.listBudgetAllocations(periodKey);

		const currentPeriod = this.budgetPeriods.find((period) => period.periodKey === periodKey);
		const sweepTargetAccount = currentPeriod?.autoSweepAccountId
			? this.accounts.find((account) => account.id === currentPeriod.autoSweepAccountId)
			: null;
		const autoSweepTargetAccountName = sweepTargetAccount ? sweepTargetAccount.name : null;

		const totalInvestments = this.accounts
			.filter((acc) => acc.type === 'INVESTMENT')
			.reduce((sum, acc) => sum + acc.balance, 0);
		const safeToSpendMetrics = computeSafeToSpend(
			this.accounts,
			allocations,
			activeDebts,
			new Date(`${periodKey}-28T23:59:59.999Z`)
		);
		const mandatoryBaseline = allocations
			.filter((alloc) => alloc.category?.categoryType === 'MANDATORY')
			.reduce((sum, alloc) => sum + alloc.allocatedAmount, 0);
		const emergencyRunway = computeEmergencyFundRunway(
			totalSavings,
			mandatoryBaseline > 0 ? mandatoryBaseline : monthlyExpense
		);

		return {
			netWorth,
			monthlyIncome,
			monthlyExpense,
			monthlySurplus: monthlyIncome - monthlyExpense,
			mainAccountBalance: mainAccount ? mainAccount.balance : 0,
			totalSavings,
			totalInvestments,
			savingsWeightedInterestRate: 2.5,
			savingsAccountsCount: 1,
			activeDebtsCount: activeDebts.length,
			totalRemainingDebt,
			activeReceivablesCount: activeReceivables.length,
			totalRemainingReceivable,
			safeToSpend: safeToSpendMetrics.safeToSpend,
			remainingMandatoryBudget: safeToSpendMetrics.remainingMandatoryBudget,
			upcomingDebtDue: safeToSpendMetrics.upcomingDebtDue,
			emergencyRunwayMonths: emergencyRunway.runwayMonths,
			autoSweepTargetAccountName,
			recentTransactions,
			budgetAllocations: allocations
		};
	}

	async getMonthlyAnalytics(filter: AnalyticsQueryFilterDTO): Promise<MonthlyAnalyticsSummary> {
		const periodKey = filter.periodKey || getCurrentPeriodKey();
		const budgetPeriod = await this.getBudgetPeriodByKey(periodKey);
		const budgetAllocations = budgetPeriod ? await this.listBudgetAllocations(budgetPeriod.id) : [];

		return buildMonthlyAnalyticsFromEntities({
			periodKey,
			selectedAccountId: filter.accountId || 'ALL',
			compareMode: filter.compareMode || 'MOM',
			trendMonths: filter.trendMonths || 6,
			transactions: this.transactions,
			accounts: this.accounts,
			categories: this.categories,
			budgetPeriod,
			budgetAllocations
		});
	}
}
