import { prisma, type Prisma } from '#lib/db';
import { getCurrentUserId } from '#lib/server/context';
import { CacheManager } from '#lib/server/cache';
import {
	formatPeriodLabelIndonesian,
	getCurrentPeriodKey,
	getDaysInPeriod,
	getLocalPeriodDateRange,
	getRecentPeriodKeys,
	parsePeriodKey,
	shiftPeriodKey
} from '#lib/utils/date';
import { buildMonthlyAnalyticsFromEntities } from '#lib/modules/financial';
import {
	computeEmergencyFundRunway,
	computeSafeToSpend
} from '#lib/modules/financial/insights-helper';
import type {
	AnalyticsQueryFilterDTO,
	MonthlyAnalyticsSummary,
	AnalyticsMonthlyTrendPoint,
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
	PaginatedResult
} from '#lib/modules/financial';

function parsePeriodDateRange(periodKey: string): { startDateTime: Date; endDateTime: Date } {
	const [yearString, monthString] = periodKey.split('-');
	const parsedYear = parseInt(yearString, 10);
	const parsedMonth = parseInt(monthString, 10);

	const startDateTime = new Date(Date.UTC(parsedYear, parsedMonth - 1, 1, 0, 0, 0, 0));
	const endDateTime = new Date(Date.UTC(parsedYear, parsedMonth, 0, 23, 59, 59, 999));

	return { startDateTime, endDateTime };
}

export class PrismaFinancialAdapter implements FinancialDataPort {
	private async getResolvedUserId(): Promise<string> {
		const contextualUserId = getCurrentUserId();
		if (contextualUserId && contextualUserId !== 'anonymous') {
			return contextualUserId;
		}

		const defaultUserRecord = await prisma.user.findFirst({
			where: { username: 'admin', deletedAt: null }
		});

		return defaultUserRecord ? defaultUserRecord.id : '11111111-1111-1111-1111-111111111111';
	}

	// Accounts
	async listAccounts(): Promise<AccountEntity[]> {
		const currentUserId = await this.getResolvedUserId();

		const accountRecords = await prisma.account.findMany({
			where: {
				deletedAt: null,
				createdBy: currentUserId
			},
			include: {
				interestCategory: true
			},
			orderBy: { createdAt: 'asc' }
		});

		return accountRecords.map((accountRecord) => ({
			id: accountRecord.id,
			name: accountRecord.name,
			type: accountRecord.type,
			balance: Number(accountRecord.balance),
			accountNumber: accountRecord.accountNumber,
			interestRatePa: accountRecord.interestRatePa ? Number(accountRecord.interestRatePa) : null,
			interestCategoryId: accountRecord.interestCategoryId,
			interestCategory: accountRecord.interestCategory
				? {
						id: accountRecord.interestCategory.id,
						name: accountRecord.interestCategory.name,
						flowType: accountRecord.interestCategory.flowType,
						categoryType: accountRecord.interestCategory.categoryType,
						incomeType: accountRecord.interestCategory.incomeType,
						iconName: accountRecord.interestCategory.iconName,
						colorHex: accountRecord.interestCategory.colorHex,
						createdAt: accountRecord.interestCategory.createdAt,
						updatedAt: accountRecord.interestCategory.updatedAt
					}
				: null,
			createdAt: accountRecord.createdAt,
			updatedAt: accountRecord.updatedAt
		}));
	}

	async getAccountById(accountId: string): Promise<AccountEntity | null> {
		const currentUserId = await this.getResolvedUserId();

		const foundAccount = await prisma.account.findFirst({
			where: {
				id: accountId,
				deletedAt: null,
				createdBy: currentUserId
			},
			include: {
				interestCategory: true
			}
		});

		if (!foundAccount) {
			return null;
		}

		return {
			id: foundAccount.id,
			name: foundAccount.name,
			type: foundAccount.type,
			balance: Number(foundAccount.balance),
			accountNumber: foundAccount.accountNumber,
			interestRatePa: foundAccount.interestRatePa ? Number(foundAccount.interestRatePa) : null,
			interestCategoryId: foundAccount.interestCategoryId,
			interestCategory: foundAccount.interestCategory
				? {
						id: foundAccount.interestCategory.id,
						name: foundAccount.interestCategory.name,
						flowType: foundAccount.interestCategory.flowType,
						categoryType: foundAccount.interestCategory.categoryType,
						incomeType: foundAccount.interestCategory.incomeType,
						iconName: foundAccount.interestCategory.iconName,
						colorHex: foundAccount.interestCategory.colorHex,
						createdAt: foundAccount.interestCategory.createdAt,
						updatedAt: foundAccount.interestCategory.updatedAt
					}
				: null,
			createdAt: foundAccount.createdAt,
			updatedAt: foundAccount.updatedAt
		};
	}

	async createAccount(accountCreationData: CreateAccountDTO): Promise<AccountEntity> {
		const currentUserId = await this.getResolvedUserId();

		const createdAccountRecord = await prisma.account.create({
			data: {
				name: accountCreationData.name,
				type: accountCreationData.type,
				balance: accountCreationData.balance,
				accountNumber: accountCreationData.accountNumber || null,
				interestRatePa: accountCreationData.interestRatePa ?? null,
				interestCategoryId: accountCreationData.interestCategoryId || null,
				createdBy: currentUserId
			},
			include: {
				interestCategory: true
			}
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);

		return {
			id: createdAccountRecord.id,
			name: createdAccountRecord.name,
			type: createdAccountRecord.type,
			balance: Number(createdAccountRecord.balance),
			accountNumber: createdAccountRecord.accountNumber,
			interestRatePa: createdAccountRecord.interestRatePa
				? Number(createdAccountRecord.interestRatePa)
				: null,
			interestCategoryId: createdAccountRecord.interestCategoryId,
			interestCategory: createdAccountRecord.interestCategory
				? {
						id: createdAccountRecord.interestCategory.id,
						name: createdAccountRecord.interestCategory.name,
						flowType: createdAccountRecord.interestCategory.flowType,
						categoryType: createdAccountRecord.interestCategory.categoryType,
						incomeType: createdAccountRecord.interestCategory.incomeType,
						iconName: createdAccountRecord.interestCategory.iconName,
						colorHex: createdAccountRecord.interestCategory.colorHex,
						createdAt: createdAccountRecord.interestCategory.createdAt,
						updatedAt: createdAccountRecord.interestCategory.updatedAt
					}
				: null,
			createdAt: createdAccountRecord.createdAt,
			updatedAt: createdAccountRecord.updatedAt
		};
	}

	async updateAccount(accountUpdateData: UpdateAccountDTO): Promise<AccountEntity> {
		const currentUserId = await this.getResolvedUserId();

		const targetAccount = await prisma.account.findFirst({
			where: {
				id: accountUpdateData.id,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (!targetAccount) {
			throw new Error(`Rekening dengan ID ${accountUpdateData.id} tidak ditemukan.`);
		}

		const updatedAccountRecord = await prisma.account.update({
			where: { id: targetAccount.id },
			data: {
				name: accountUpdateData.name,
				type: accountUpdateData.type,
				accountNumber: accountUpdateData.accountNumber || null,
				interestRatePa:
					accountUpdateData.interestRatePa !== undefined
						? accountUpdateData.interestRatePa
						: undefined,
				interestCategoryId:
					accountUpdateData.interestCategoryId !== undefined
						? accountUpdateData.interestCategoryId
						: undefined,
				...(accountUpdateData.balance !== undefined ? { balance: accountUpdateData.balance } : {})
			},
			include: {
				interestCategory: true
			}
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);

		return {
			id: updatedAccountRecord.id,
			name: updatedAccountRecord.name,
			type: updatedAccountRecord.type,
			balance: Number(updatedAccountRecord.balance),
			accountNumber: updatedAccountRecord.accountNumber,
			interestRatePa: updatedAccountRecord.interestRatePa
				? Number(updatedAccountRecord.interestRatePa)
				: null,
			interestCategoryId: updatedAccountRecord.interestCategoryId,
			interestCategory: updatedAccountRecord.interestCategory
				? {
						id: updatedAccountRecord.interestCategory.id,
						name: updatedAccountRecord.interestCategory.name,
						flowType: updatedAccountRecord.interestCategory.flowType,
						categoryType: updatedAccountRecord.interestCategory.categoryType,
						incomeType: updatedAccountRecord.interestCategory.incomeType,
						iconName: updatedAccountRecord.interestCategory.iconName,
						colorHex: updatedAccountRecord.interestCategory.colorHex,
						createdAt: updatedAccountRecord.interestCategory.createdAt,
						updatedAt: updatedAccountRecord.interestCategory.updatedAt
					}
				: null,
			createdAt: updatedAccountRecord.createdAt,
			updatedAt: updatedAccountRecord.updatedAt
		};
	}

	async deleteAccount(accountId: string): Promise<void> {
		const currentUserId = await this.getResolvedUserId();

		const relatedTransactionsCount = await prisma.transaction.count({
			where: {
				deletedAt: null,
				createdBy: currentUserId,
				OR: [{ accountId }, { toAccountId: accountId }]
			}
		});

		if (relatedTransactionsCount > 0) {
			throw new Error(
				`Rekening tidak dapat dihapus karena masih memiliki relasi dengan ${relatedTransactionsCount} catatan transaksi mutasi. Hapus transaksi terkait terlebih dahulu.`
			);
		}

		await prisma.account.update({
			where: { id: accountId },
			data: { deletedAt: new Date() }
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);
	}

	// Budget Categories
	async listBudgetCategories(flowType?: CategoryFlowTypeEnum): Promise<BudgetCategoryEntity[]> {
		const currentUserId = await this.getResolvedUserId();

		const categoryRecords = await prisma.budgetCategory.findMany({
			where: {
				deletedAt: null,
				createdBy: currentUserId,
				...(flowType ? { flowType } : {})
			},
			orderBy: { createdAt: 'asc' }
		});

		return categoryRecords.map((categoryRecord) => ({
			id: categoryRecord.id,
			name: categoryRecord.name,
			flowType: categoryRecord.flowType,
			categoryType: categoryRecord.categoryType,
			incomeType: categoryRecord.incomeType,
			iconName: categoryRecord.iconName,
			colorHex: categoryRecord.colorHex,
			createdAt: categoryRecord.createdAt,
			updatedAt: categoryRecord.updatedAt
		}));
	}

	async getBudgetCategoryById(categoryId: string): Promise<BudgetCategoryEntity | null> {
		const currentUserId = await this.getResolvedUserId();

		const foundCategory = await prisma.budgetCategory.findFirst({
			where: {
				id: categoryId,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (!foundCategory) {
			return null;
		}

		return {
			id: foundCategory.id,
			name: foundCategory.name,
			flowType: foundCategory.flowType,
			categoryType: foundCategory.categoryType,
			incomeType: foundCategory.incomeType,
			iconName: foundCategory.iconName,
			colorHex: foundCategory.colorHex,
			createdAt: foundCategory.createdAt,
			updatedAt: foundCategory.updatedAt
		};
	}

	async createBudgetCategory(
		categoryCreationData: CreateBudgetCategoryDTO
	): Promise<BudgetCategoryEntity> {
		const currentUserId = await this.getResolvedUserId();

		const createdCategoryRecord = await prisma.budgetCategory.create({
			data: {
				name: categoryCreationData.name,
				flowType: categoryCreationData.flowType || 'EXPENSE',
				categoryType: categoryCreationData.categoryType || 'MANDATORY',
				incomeType: categoryCreationData.incomeType || null,
				iconName: categoryCreationData.iconName || 'category',
				colorHex: categoryCreationData.colorHex || '#C9A96A',
				createdBy: currentUserId
			}
		});

		return {
			id: createdCategoryRecord.id,
			name: createdCategoryRecord.name,
			flowType: createdCategoryRecord.flowType,
			categoryType: createdCategoryRecord.categoryType,
			incomeType: createdCategoryRecord.incomeType,
			iconName: createdCategoryRecord.iconName,
			colorHex: createdCategoryRecord.colorHex,
			createdAt: createdCategoryRecord.createdAt,
			updatedAt: createdCategoryRecord.updatedAt
		};
	}

	async updateBudgetCategory(
		categoryId: string,
		categoryUpdateData: UpdateBudgetCategoryDTO
	): Promise<BudgetCategoryEntity> {
		const currentUserId = await this.getResolvedUserId();

		const existingCategory = await prisma.budgetCategory.findFirst({
			where: {
				id: categoryId,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (!existingCategory) {
			throw new Error(`Kategori dengan ID ${categoryId} tidak ditemukan.`);
		}

		const updatedCategoryRecord = await prisma.budgetCategory.update({
			where: { id: categoryId },
			data: {
				...(categoryUpdateData.name ? { name: categoryUpdateData.name } : {}),
				...(categoryUpdateData.flowType ? { flowType: categoryUpdateData.flowType } : {}),
				...(categoryUpdateData.categoryType
					? { categoryType: categoryUpdateData.categoryType }
					: {}),
				...(categoryUpdateData.incomeType !== undefined
					? { incomeType: categoryUpdateData.incomeType }
					: {}),
				...(categoryUpdateData.iconName ? { iconName: categoryUpdateData.iconName } : {}),
				...(categoryUpdateData.colorHex ? { colorHex: categoryUpdateData.colorHex } : {})
			}
		});

		return {
			id: updatedCategoryRecord.id,
			name: updatedCategoryRecord.name,
			flowType: updatedCategoryRecord.flowType,
			categoryType: updatedCategoryRecord.categoryType,
			incomeType: updatedCategoryRecord.incomeType,
			iconName: updatedCategoryRecord.iconName,
			colorHex: updatedCategoryRecord.colorHex,
			createdAt: updatedCategoryRecord.createdAt,
			updatedAt: updatedCategoryRecord.updatedAt
		};
	}

	async deleteBudgetCategory(categoryId: string): Promise<void> {
		const currentUserId = await this.getResolvedUserId();

		const relatedTransactionsCount = await prisma.transaction.count({
			where: {
				categoryId,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (relatedTransactionsCount > 0) {
			throw new Error(
				`Kategori tidak dapat dihapus karena masih digunakan oleh ${relatedTransactionsCount} catatan transaksi. Ubah atau hapus transaksi terkait terlebih dahulu.`
			);
		}

		const relatedAllocationsCount = await prisma.budgetAllocation.count({
			where: {
				categoryId,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (relatedAllocationsCount > 0) {
			throw new Error(
				`Kategori tidak dapat dihapus karena masih terdaftar dalam ${relatedAllocationsCount} alokasi pos anggaran bulanan. Hapus alokasi anggaran terkait terlebih dahulu.`
			);
		}

		await prisma.budgetCategory.update({
			where: { id: categoryId },
			data: { deletedAt: new Date() }
		});
	}

	// Budget Periods & Allocations
	async listBudgetPeriods(): Promise<BudgetPeriodEntity[]> {
		const currentUserId = await this.getResolvedUserId();

		const periodRecords = await prisma.budgetPeriod.findMany({
			where: {
				deletedAt: null,
				createdBy: currentUserId
			},
			orderBy: { periodKey: 'desc' }
		});

		return periodRecords.map((periodRecord) => ({
			id: periodRecord.id,
			periodKey: periodRecord.periodKey,
			targetIncomeFix: Number(periodRecord.targetIncomeFix),
			targetIncomePot: Number(periodRecord.targetIncomePot),
			autoSweepAccountId: periodRecord.autoSweepAccountId ?? null,
			notes: periodRecord.notes,
			createdAt: periodRecord.createdAt,
			updatedAt: periodRecord.updatedAt
		}));
	}

	async getBudgetPeriodByKey(periodKey: string): Promise<BudgetPeriodEntity | null> {
		const currentUserId = await this.getResolvedUserId();

		const foundPeriod = await prisma.budgetPeriod.findFirst({
			where: {
				periodKey,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (!foundPeriod) {
			return null;
		}

		return {
			id: foundPeriod.id,
			periodKey: foundPeriod.periodKey,
			targetIncomeFix: Number(foundPeriod.targetIncomeFix),
			targetIncomePot: Number(foundPeriod.targetIncomePot),
			autoSweepAccountId: foundPeriod.autoSweepAccountId ?? null,
			notes: foundPeriod.notes,
			createdAt: foundPeriod.createdAt,
			updatedAt: foundPeriod.updatedAt
		};
	}

	async createBudgetPeriod(periodCreationData: CreateBudgetPeriodDTO): Promise<BudgetPeriodEntity> {
		const currentUserId = await this.getResolvedUserId();

		const existingPeriod = await prisma.budgetPeriod.findFirst({
			where: {
				periodKey: periodCreationData.periodKey,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (existingPeriod) {
			const updatedPeriodRecord = await prisma.budgetPeriod.update({
				where: { id: existingPeriod.id },
				data: {
					targetIncomeFix: periodCreationData.targetIncomeFix,
					targetIncomePot: periodCreationData.targetIncomePot,
					autoSweepAccountId: periodCreationData.autoSweepAccountId ?? null,
					notes: periodCreationData.notes || null
				}
			});

			return {
				id: updatedPeriodRecord.id,
				periodKey: updatedPeriodRecord.periodKey,
				targetIncomeFix: Number(updatedPeriodRecord.targetIncomeFix),
				targetIncomePot: Number(updatedPeriodRecord.targetIncomePot),
				autoSweepAccountId: updatedPeriodRecord.autoSweepAccountId ?? null,
				notes: updatedPeriodRecord.notes,
				createdAt: updatedPeriodRecord.createdAt,
				updatedAt: updatedPeriodRecord.updatedAt
			};
		}

		const createdPeriodRecord = await prisma.budgetPeriod.create({
			data: {
				periodKey: periodCreationData.periodKey,
				targetIncomeFix: periodCreationData.targetIncomeFix,
				targetIncomePot: periodCreationData.targetIncomePot,
				autoSweepAccountId: periodCreationData.autoSweepAccountId ?? null,
				notes: periodCreationData.notes || null,
				createdBy: currentUserId
			}
		});

		return {
			id: createdPeriodRecord.id,
			periodKey: createdPeriodRecord.periodKey,
			targetIncomeFix: Number(createdPeriodRecord.targetIncomeFix),
			targetIncomePot: Number(createdPeriodRecord.targetIncomePot),
			autoSweepAccountId: createdPeriodRecord.autoSweepAccountId ?? null,
			notes: createdPeriodRecord.notes,
			createdAt: createdPeriodRecord.createdAt,
			updatedAt: createdPeriodRecord.updatedAt
		};
	}

	async copyBudgetFromPreviousPeriod(
		targetPeriodKey: string,
		sourcePeriodKeyParam?: string
	): Promise<{
		createdPeriod: BudgetPeriodEntity;
		copiedAllocationsCount: number;
	}> {
		const currentUserId = await this.getResolvedUserId();

		let sourcePeriodRecord = null;
		if (sourcePeriodKeyParam) {
			sourcePeriodRecord = await prisma.budgetPeriod.findFirst({
				where: {
					periodKey: sourcePeriodKeyParam,
					deletedAt: null,
					createdBy: currentUserId
				},
				include: {
					allocations: {
						where: { deletedAt: null }
					}
				}
			});
		} else {
			sourcePeriodRecord = await prisma.budgetPeriod.findFirst({
				where: {
					periodKey: { lt: targetPeriodKey },
					deletedAt: null,
					createdBy: currentUserId
				},
				include: {
					allocations: {
						where: { deletedAt: null }
					}
				},
				orderBy: { periodKey: 'desc' }
			});

			if (!sourcePeriodRecord) {
				sourcePeriodRecord = await prisma.budgetPeriod.findFirst({
					where: {
						deletedAt: null,
						createdBy: currentUserId,
						periodKey: { not: targetPeriodKey }
					},
					include: {
						allocations: {
							where: { deletedAt: null }
						}
					},
					orderBy: { periodKey: 'desc' }
				});
			}
		}

		if (!sourcePeriodRecord) {
			throw new Error('Tidak ada data anggaran periode sebelumnya yang dapat disalin.');
		}

		if (sourcePeriodRecord.allocations.length === 0) {
			throw new Error(
				`Periode ${sourcePeriodRecord.periodKey} belum memiliki pos alokasi anggaran.`
			);
		}

		const transactionResult = await prisma.$transaction(async (transactionClient) => {
			let targetPeriod = await transactionClient.budgetPeriod.findFirst({
				where: {
					periodKey: targetPeriodKey,
					deletedAt: null,
					createdBy: currentUserId
				}
			});

			if (!targetPeriod) {
				targetPeriod = await transactionClient.budgetPeriod.create({
					data: {
						periodKey: targetPeriodKey,
						targetIncomeFix: sourcePeriodRecord.targetIncomeFix,
						targetIncomePot: sourcePeriodRecord.targetIncomePot,
						autoSweepAccountId: sourcePeriodRecord.autoSweepAccountId,
						notes: `Disalin dari periode ${sourcePeriodRecord.periodKey}`,
						createdBy: currentUserId
					}
				});
			} else {
				targetPeriod = await transactionClient.budgetPeriod.update({
					where: { id: targetPeriod.id },
					data: {
						targetIncomeFix: sourcePeriodRecord.targetIncomeFix,
						targetIncomePot: sourcePeriodRecord.targetIncomePot,
						autoSweepAccountId: sourcePeriodRecord.autoSweepAccountId,
						notes: `Disalin dari periode ${sourcePeriodRecord.periodKey}`,
						updatedBy: currentUserId
					}
				});
			}

			let totalCopiedAllocations = 0;
			for (const sourceAllocation of sourcePeriodRecord.allocations) {
				const existingAllocation = await transactionClient.budgetAllocation.findFirst({
					where: {
						periodId: targetPeriod.id,
						categoryId: sourceAllocation.categoryId,
						deletedAt: null
					}
				});

				if (!existingAllocation) {
					await transactionClient.budgetAllocation.create({
						data: {
							periodId: targetPeriod.id,
							categoryId: sourceAllocation.categoryId,
							allocatedAmount: sourceAllocation.allocatedAmount,
							createdBy: currentUserId
						}
					});
					totalCopiedAllocations++;
				} else {
					await transactionClient.budgetAllocation.update({
						where: { id: existingAllocation.id },
						data: {
							allocatedAmount: sourceAllocation.allocatedAmount,
							updatedBy: currentUserId
						}
					});
					totalCopiedAllocations++;
				}
			}

			return {
				createdPeriod: {
					id: targetPeriod.id,
					periodKey: targetPeriod.periodKey,
					targetIncomeFix: Number(targetPeriod.targetIncomeFix),
					targetIncomePot: Number(targetPeriod.targetIncomePot),
					autoSweepAccountId: targetPeriod.autoSweepAccountId ?? null,
					notes: targetPeriod.notes,
					createdAt: targetPeriod.createdAt,
					updatedAt: targetPeriod.updatedAt
				},
				copiedAllocationsCount: totalCopiedAllocations
			};
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);

		return transactionResult;
	}

	async listBudgetAllocations(periodIdentifier: string): Promise<BudgetAllocationEntity[]> {
		const currentUserId = await this.getResolvedUserId();

		const resolvedPeriodRecord = await prisma.budgetPeriod.findFirst({
			where: {
				deletedAt: null,
				createdBy: currentUserId,
				OR: [{ id: periodIdentifier }, { periodKey: periodIdentifier }]
			}
		});

		if (!resolvedPeriodRecord) {
			return [];
		}

		const allocationRecords = await prisma.budgetAllocation.findMany({
			where: {
				periodId: resolvedPeriodRecord.id,
				deletedAt: null,
				createdBy: currentUserId
			},
			include: {
				category: true
			}
		});

		const { startDateTime, endDateTime } = parsePeriodDateRange(resolvedPeriodRecord.periodKey);

		const monthlyExpenseTransactions = await prisma.transaction.findMany({
			where: {
				deletedAt: null,
				createdBy: currentUserId,
				type: 'EXPENSE',
				transactionDate: {
					gte: startDateTime,
					lte: endDateTime
				}
			},
			select: {
				categoryId: true,
				amount: true
			}
		});

		const categorySpendingMap = new Map<string, number>();
		for (const transactionRecord of monthlyExpenseTransactions) {
			if (transactionRecord.categoryId) {
				const currentTotal = categorySpendingMap.get(transactionRecord.categoryId) || 0;
				categorySpendingMap.set(
					transactionRecord.categoryId,
					currentTotal + Number(transactionRecord.amount)
				);
			}
		}

		return allocationRecords.map((allocationRecord) => {
			const spentAmount = categorySpendingMap.get(allocationRecord.categoryId) || 0;

			return {
				id: allocationRecord.id,
				periodId: allocationRecord.periodId,
				categoryId: allocationRecord.categoryId,
				allocatedAmount: Number(allocationRecord.allocatedAmount),
				spentAmount,
				category: {
					id: allocationRecord.category.id,
					name: allocationRecord.category.name,
					flowType: allocationRecord.category.flowType,
					categoryType: allocationRecord.category.categoryType,
					incomeType: allocationRecord.category.incomeType,
					iconName: allocationRecord.category.iconName,
					colorHex: allocationRecord.category.colorHex,
					createdAt: allocationRecord.category.createdAt,
					updatedAt: allocationRecord.category.updatedAt
				},
				createdAt: allocationRecord.createdAt,
				updatedAt: allocationRecord.updatedAt
			};
		});
	}

	async upsertBudgetAllocation(
		allocationData: CreateBudgetAllocationDTO
	): Promise<BudgetAllocationEntity> {
		const currentUserId = await this.getResolvedUserId();

		let resolvedPeriodRecord = await prisma.budgetPeriod.findFirst({
			where: {
				deletedAt: null,
				createdBy: currentUserId,
				OR: [{ id: allocationData.periodId }, { periodKey: allocationData.periodId }]
			}
		});

		if (!resolvedPeriodRecord) {
			const periodKey = /^\d{4}-\d{2}$/.test(allocationData.periodId)
				? allocationData.periodId
				: getCurrentPeriodKey();

			resolvedPeriodRecord = await prisma.budgetPeriod.create({
				data: {
					periodKey,
					targetIncomeFix: 0,
					targetIncomePot: 0,
					createdBy: currentUserId
				}
			});
		}

		const targetPeriodId = resolvedPeriodRecord.id;

		const existingAllocation = await prisma.budgetAllocation.findFirst({
			where: {
				periodId: targetPeriodId,
				categoryId: allocationData.categoryId,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (existingAllocation) {
			const updatedAllocationRecord = await prisma.budgetAllocation.update({
				where: { id: existingAllocation.id },
				data: {
					allocatedAmount: allocationData.allocatedAmount
				},
				include: {
					category: true
				}
			});

			return {
				id: updatedAllocationRecord.id,
				periodId: updatedAllocationRecord.periodId,
				categoryId: updatedAllocationRecord.categoryId,
				allocatedAmount: Number(updatedAllocationRecord.allocatedAmount),
				category: {
					id: updatedAllocationRecord.category.id,
					name: updatedAllocationRecord.category.name,
					flowType: updatedAllocationRecord.category.flowType,
					categoryType: updatedAllocationRecord.category.categoryType,
					incomeType: updatedAllocationRecord.category.incomeType,
					iconName: updatedAllocationRecord.category.iconName,
					colorHex: updatedAllocationRecord.category.colorHex,
					createdAt: updatedAllocationRecord.category.createdAt,
					updatedAt: updatedAllocationRecord.category.updatedAt
				},
				createdAt: updatedAllocationRecord.createdAt,
				updatedAt: updatedAllocationRecord.updatedAt
			};
		}

		const createdAllocationRecord = await prisma.budgetAllocation.create({
			data: {
				periodId: targetPeriodId,
				categoryId: allocationData.categoryId,
				allocatedAmount: allocationData.allocatedAmount,
				createdBy: currentUserId
			},
			include: {
				category: true
			}
		});

		return {
			id: createdAllocationRecord.id,
			periodId: createdAllocationRecord.periodId,
			categoryId: createdAllocationRecord.categoryId,
			allocatedAmount: Number(createdAllocationRecord.allocatedAmount),
			category: {
				id: createdAllocationRecord.category.id,
				name: createdAllocationRecord.category.name,
				flowType: createdAllocationRecord.category.flowType,
				categoryType: createdAllocationRecord.category.categoryType,
				incomeType: createdAllocationRecord.category.incomeType,
				iconName: createdAllocationRecord.category.iconName,
				colorHex: createdAllocationRecord.category.colorHex,
				createdAt: createdAllocationRecord.category.createdAt,
				updatedAt: createdAllocationRecord.category.updatedAt
			},
			createdAt: createdAllocationRecord.createdAt,
			updatedAt: createdAllocationRecord.updatedAt
		};
	}

	async deleteBudgetAllocation(allocationId: string): Promise<void> {
		const currentUserId = await this.getResolvedUserId();

		const targetAllocation = await prisma.budgetAllocation.findFirst({
			where: {
				id: allocationId,
				deletedAt: null,
				createdBy: currentUserId
			},
			include: { period: true }
		});

		if (!targetAllocation) {
			return;
		}

		const { startDateTime, endDateTime } = parsePeriodDateRange(targetAllocation.period.periodKey);

		const relatedTransactionsCount = await prisma.transaction.count({
			where: {
				categoryId: targetAllocation.categoryId,
				deletedAt: null,
				createdBy: currentUserId,
				transactionDate: {
					gte: startDateTime,
					lte: endDateTime
				}
			}
		});

		if (relatedTransactionsCount > 0) {
			throw new Error(
				`Alokasi pos anggaran tidak dapat dihapus karena sudah memiliki ${relatedTransactionsCount} transaksi realisasi pengeluaran pada periode ini. Anda dapat mengatur kuotanya menjadi 0 jika tidak lagi digunakan.`
			);
		}

		await prisma.budgetAllocation.update({
			where: { id: allocationId },
			data: { deletedAt: new Date() }
		});
	}

	// Transactions
	async listTransactions(
		filterCriteria: TransactionFilterDTO
	): Promise<PaginatedResult<TransactionEntity>> {
		const currentUserId = await this.getResolvedUserId();

		const whereConditions: {
			deletedAt: null;
			createdBy: string;
			transactionDate?: { gte: Date; lte: Date };
			type?: TransactionTypeEnum;
			categoryId?: string;
			OR?: Array<{ accountId: string } | { toAccountId: string }>;
			description?: { contains: string; mode: 'insensitive' };
		} = {
			deletedAt: null,
			createdBy: currentUserId
		};

		if (filterCriteria.periodMonth) {
			const { startDateTime, endDateTime } = parsePeriodDateRange(filterCriteria.periodMonth);
			whereConditions.transactionDate = {
				gte: startDateTime,
				lte: endDateTime
			};
		}

		if (
			filterCriteria.type === 'INCOME' ||
			filterCriteria.type === 'EXPENSE' ||
			filterCriteria.type === 'TRANSFER' ||
			filterCriteria.type === 'DEBT_PAYMENT' ||
			filterCriteria.type === 'RECEIVABLE_DISBURSEMENT' ||
			filterCriteria.type === 'RECEIVABLE_PAYMENT'
		) {
			whereConditions.type = filterCriteria.type;
		}

		if (filterCriteria.categoryId && filterCriteria.categoryId !== 'ALL') {
			whereConditions.categoryId = filterCriteria.categoryId;
		}

		if (filterCriteria.accountId && filterCriteria.accountId !== 'ALL') {
			whereConditions.OR = [
				{ accountId: filterCriteria.accountId },
				{ toAccountId: filterCriteria.accountId }
			];
		}

		if (filterCriteria.searchQuery && filterCriteria.searchQuery.trim()) {
			whereConditions.description = {
				contains: filterCriteria.searchQuery.trim(),
				mode: 'insensitive'
			};
		}

		const totalRecords = await prisma.transaction.count({
			where: whereConditions
		});

		const recordsPerPage = filterCriteria.limit || 20;
		const currentPage = filterCriteria.page || 1;
		const skipOffset = (currentPage - 1) * recordsPerPage;

		const transactionRecords = await prisma.transaction.findMany({
			where: whereConditions,
			include: {
				account: true,
				category: true
			},
			orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
			skip: skipOffset,
			take: recordsPerPage
		});

		const enrichedTransactions: TransactionEntity[] = transactionRecords.map(
			(transactionRecord) => ({
				id: transactionRecord.id,
				accountId: transactionRecord.accountId,
				toAccountId: transactionRecord.toAccountId,
				categoryId: transactionRecord.categoryId,
				debtRecordId: transactionRecord.debtRecordId,
				type: transactionRecord.type,
				amount: Number(transactionRecord.amount),
				transactionDate: transactionRecord.transactionDate,
				description: transactionRecord.description,
				receiptPath: transactionRecord.receiptPath,
				account: {
					id: transactionRecord.account.id,
					name: transactionRecord.account.name,
					type: transactionRecord.account.type,
					balance: Number(transactionRecord.account.balance),
					accountNumber: transactionRecord.account.accountNumber,
					interestRatePa: null,
					createdAt: transactionRecord.account.createdAt,
					updatedAt: transactionRecord.account.updatedAt
				},
				category: transactionRecord.category
					? {
							id: transactionRecord.category.id,
							name: transactionRecord.category.name,
							flowType: transactionRecord.category.flowType,
							categoryType: transactionRecord.category.categoryType,
							incomeType: transactionRecord.category.incomeType,
							iconName: transactionRecord.category.iconName,
							colorHex: transactionRecord.category.colorHex,
							createdAt: transactionRecord.category.createdAt,
							updatedAt: transactionRecord.category.updatedAt
						}
					: undefined,
				createdAt: transactionRecord.createdAt,
				updatedAt: transactionRecord.updatedAt
			})
		);

		return {
			data: enrichedTransactions,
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

	private async applyTransactionEffects(
		transactionClient: Prisma.TransactionClient,
		currentUserId: string,
		transactionData: CreateTransactionDTO
	): Promise<string | null> {
		let resolvedDebtRecordId = transactionData.debtRecordId || null;

		if (transactionData.type === 'EXPENSE') {
			await transactionClient.account.update({
				where: { id: transactionData.accountId },
				data: { balance: { decrement: transactionData.amount } }
			});
		} else if (transactionData.type === 'DEBT_PAYMENT') {
			if (!resolvedDebtRecordId) {
				throw new Error('Catatan utang wajib dipilih untuk pembayaran utang.');
			}

			const debtRecord = await transactionClient.debtRecord.findFirst({
				where: {
					id: resolvedDebtRecordId,
					deletedAt: null,
					createdBy: currentUserId
				}
			});

			if (!debtRecord || debtRecord.type !== 'PAYABLE') {
				throw new Error('Catatan utang yang dipilih tidak ditemukan.');
			}

			const currentRemaining = Number(debtRecord.remainingAmount);
			if (transactionData.amount > currentRemaining) {
				throw new Error(
					`Nominal pembayaran tidak boleh melebihi sisa utang (Rp ${currentRemaining.toLocaleString('id-ID')}).`
				);
			}

			await transactionClient.account.update({
				where: { id: transactionData.accountId },
				data: { balance: { decrement: transactionData.amount } }
			});

			const calculatedRemainingAmount = Math.max(0, currentRemaining - transactionData.amount);
			await transactionClient.debtRecord.update({
				where: { id: resolvedDebtRecordId },
				data: {
					remainingAmount: calculatedRemainingAmount,
					status: this.resolveDebtStatus(
						Number(debtRecord.principalAmount),
						calculatedRemainingAmount
					)
				}
			});
		} else if (transactionData.type === 'RECEIVABLE_DISBURSEMENT') {
			await transactionClient.account.update({
				where: { id: transactionData.accountId },
				data: { balance: { decrement: transactionData.amount } }
			});

			if (resolvedDebtRecordId) {
				const existingReceivable = await transactionClient.debtRecord.findFirst({
					where: {
						id: resolvedDebtRecordId,
						deletedAt: null,
						createdBy: currentUserId
					}
				});
				if (!existingReceivable || existingReceivable.type !== 'RECEIVABLE') {
					throw new Error('Catatan piutang yang dipilih tidak ditemukan.');
				}
			} else {
				const borrowerName = transactionData.borrowerName?.trim();
				if (!borrowerName || borrowerName.length < 2) {
					throw new Error('Nama peminjam minimal 2 karakter.');
				}

				const createdReceivable = await transactionClient.debtRecord.create({
					data: {
						type: 'RECEIVABLE',
						creditorName: borrowerName,
						principalAmount: transactionData.amount,
						remainingAmount: transactionData.amount,
						dueDate: transactionData.dueDate ? new Date(transactionData.dueDate) : null,
						status: 'UNPAID',
						notes: transactionData.description,
						createdBy: currentUserId
					}
				});
				resolvedDebtRecordId = createdReceivable.id;
			}
		} else if (transactionData.type === 'RECEIVABLE_PAYMENT') {
			if (!resolvedDebtRecordId) {
				throw new Error('Catatan piutang wajib dipilih untuk penerimaan piutang.');
			}

			const receivableRecord = await transactionClient.debtRecord.findFirst({
				where: {
					id: resolvedDebtRecordId,
					deletedAt: null,
					createdBy: currentUserId
				}
			});

			if (!receivableRecord || receivableRecord.type !== 'RECEIVABLE') {
				throw new Error('Catatan piutang yang dipilih tidak ditemukan.');
			}

			const currentRemaining = Number(receivableRecord.remainingAmount);
			if (transactionData.amount > currentRemaining) {
				throw new Error(
					`Nominal penerimaan tidak boleh melebihi sisa piutang (Rp ${currentRemaining.toLocaleString('id-ID')}).`
				);
			}

			await transactionClient.account.update({
				where: { id: transactionData.accountId },
				data: { balance: { increment: transactionData.amount } }
			});

			const calculatedRemainingAmount = Math.max(0, currentRemaining - transactionData.amount);
			await transactionClient.debtRecord.update({
				where: { id: resolvedDebtRecordId },
				data: {
					remainingAmount: calculatedRemainingAmount,
					status: this.resolveDebtStatus(
						Number(receivableRecord.principalAmount),
						calculatedRemainingAmount
					)
				}
			});
		} else if (transactionData.type === 'INCOME') {
			await transactionClient.account.update({
				where: { id: transactionData.accountId },
				data: { balance: { increment: transactionData.amount } }
			});
		} else if (transactionData.type === 'TRANSFER') {
			if (!transactionData.toAccountId) {
				throw new Error('Rekening tujuan transfer wajib diisi.');
			}
			if (transactionData.toAccountId === transactionData.accountId) {
				throw new Error('Rekening asal dan tujuan tidak boleh sama.');
			}

			const targetAccount = await transactionClient.account.findFirst({
				where: {
					id: transactionData.toAccountId,
					deletedAt: null,
					createdBy: currentUserId
				}
			});

			if (!targetAccount) {
				throw new Error(`Rekening tujuan ${transactionData.toAccountId} tidak ditemukan.`);
			}

			await transactionClient.account.update({
				where: { id: transactionData.accountId },
				data: { balance: { decrement: transactionData.amount } }
			});

			await transactionClient.account.update({
				where: { id: transactionData.toAccountId },
				data: { balance: { increment: transactionData.amount } }
			});
		}

		return resolvedDebtRecordId;
	}

	private async rollbackTransactionEffects(
		transactionClient: Prisma.TransactionClient,
		currentUserId: string,
		existingTransaction: {
			id: string;
			type: TransactionTypeEnum;
			amount: Prisma.Decimal | number;
			accountId: string;
			toAccountId: string | null;
			debtRecordId: string | null;
		},
		options: { preserveLinkedReceivable?: boolean } = {}
	): Promise<void> {
		const previousAmount = Number(existingTransaction.amount);

		if (existingTransaction.type === 'EXPENSE' || existingTransaction.type === 'DEBT_PAYMENT') {
			await transactionClient.account.update({
				where: { id: existingTransaction.accountId },
				data: { balance: { increment: previousAmount } }
			});

			if (existingTransaction.type === 'DEBT_PAYMENT' && existingTransaction.debtRecordId) {
				const associatedDebt = await transactionClient.debtRecord.findFirst({
					where: {
						id: existingTransaction.debtRecordId,
						deletedAt: null,
						createdBy: currentUserId
					}
				});

				if (associatedDebt) {
					const principal = Number(associatedDebt.principalAmount);
					const restoredRemaining = Math.min(
						principal,
						Number(associatedDebt.remainingAmount) + previousAmount
					);
					await transactionClient.debtRecord.update({
						where: { id: existingTransaction.debtRecordId },
						data: {
							remainingAmount: restoredRemaining,
							status: this.resolveDebtStatus(principal, restoredRemaining)
						}
					});
				}
			}
		} else if (existingTransaction.type === 'RECEIVABLE_PAYMENT') {
			await transactionClient.account.update({
				where: { id: existingTransaction.accountId },
				data: { balance: { decrement: previousAmount } }
			});

			if (existingTransaction.debtRecordId) {
				const associatedReceivable = await transactionClient.debtRecord.findFirst({
					where: {
						id: existingTransaction.debtRecordId,
						deletedAt: null,
						createdBy: currentUserId
					}
				});

				if (associatedReceivable) {
					const principal = Number(associatedReceivable.principalAmount);
					const restoredRemaining = Math.min(
						principal,
						Number(associatedReceivable.remainingAmount) + previousAmount
					);
					await transactionClient.debtRecord.update({
						where: { id: existingTransaction.debtRecordId },
						data: {
							remainingAmount: restoredRemaining,
							status: this.resolveDebtStatus(principal, restoredRemaining)
						}
					});
				}
			}
		} else if (existingTransaction.type === 'RECEIVABLE_DISBURSEMENT') {
			await transactionClient.account.update({
				where: { id: existingTransaction.accountId },
				data: { balance: { increment: previousAmount } }
			});

			if (!options.preserveLinkedReceivable && existingTransaction.debtRecordId) {
				const associatedReceivable = await transactionClient.debtRecord.findFirst({
					where: {
						id: existingTransaction.debtRecordId,
						deletedAt: null,
						createdBy: currentUserId
					}
				});

				if (associatedReceivable) {
					const paymentCount = await transactionClient.transaction.count({
						where: {
							debtRecordId: associatedReceivable.id,
							id: { not: existingTransaction.id },
							deletedAt: null,
							createdBy: currentUserId
						}
					});

					if (
						paymentCount > 0 ||
						Number(associatedReceivable.remainingAmount) <
							Number(associatedReceivable.principalAmount)
					) {
						throw new Error(
							'Transaksi pemberian piutang tidak dapat diubah atau dihapus karena sudah ada penerimaan pembayaran pada piutang terkait.'
						);
					}

					await transactionClient.debtRecord.update({
						where: { id: associatedReceivable.id },
						data: { deletedAt: new Date() }
					});
				}
			}
		} else if (existingTransaction.type === 'INCOME') {
			await transactionClient.account.update({
				where: { id: existingTransaction.accountId },
				data: { balance: { decrement: previousAmount } }
			});
		} else if (existingTransaction.type === 'TRANSFER' && existingTransaction.toAccountId) {
			await transactionClient.account.update({
				where: { id: existingTransaction.accountId },
				data: { balance: { increment: previousAmount } }
			});

			await transactionClient.account.update({
				where: { id: existingTransaction.toAccountId },
				data: { balance: { decrement: previousAmount } }
			});
		}
	}

	async createTransaction(
		transactionData: CreateTransactionDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity> {
		const currentUserId = await this.getResolvedUserId();

		const createdTransaction = await prisma.$transaction(async (transactionClient) => {
			const sourceAccount = await transactionClient.account.findFirst({
				where: {
					id: transactionData.accountId,
					deletedAt: null,
					createdBy: currentUserId
				}
			});

			if (!sourceAccount) {
				throw new Error(`Rekening dengan ID ${transactionData.accountId} tidak ditemukan.`);
			}

			const resolvedDebtRecordId = await this.applyTransactionEffects(
				transactionClient,
				currentUserId,
				transactionData
			);

			const createdTransactionRecord = await transactionClient.transaction.create({
				data: {
					accountId: transactionData.accountId,
					toAccountId: transactionData.toAccountId || null,
					categoryId: transactionData.categoryId || null,
					debtRecordId: resolvedDebtRecordId,
					type: transactionData.type,
					amount: transactionData.amount,
					transactionDate: new Date(transactionData.transactionDate),
					description: transactionData.description,
					receiptPath: receiptPath || null,
					createdBy: currentUserId
				},
				include: {
					account: true,
					category: true
				}
			});

			return {
				id: createdTransactionRecord.id,
				accountId: createdTransactionRecord.accountId,
				toAccountId: createdTransactionRecord.toAccountId,
				categoryId: createdTransactionRecord.categoryId,
				debtRecordId: createdTransactionRecord.debtRecordId,
				type: createdTransactionRecord.type,
				amount: Number(createdTransactionRecord.amount),
				transactionDate: createdTransactionRecord.transactionDate,
				description: createdTransactionRecord.description,
				receiptPath: createdTransactionRecord.receiptPath,
				account: {
					id: createdTransactionRecord.account.id,
					name: createdTransactionRecord.account.name,
					type: createdTransactionRecord.account.type,
					balance: Number(createdTransactionRecord.account.balance),
					accountNumber: createdTransactionRecord.account.accountNumber,
					interestRatePa: null,
					createdAt: createdTransactionRecord.account.createdAt,
					updatedAt: createdTransactionRecord.account.updatedAt
				},
				category: createdTransactionRecord.category
					? {
							id: createdTransactionRecord.category.id,
							name: createdTransactionRecord.category.name,
							flowType: createdTransactionRecord.category.flowType,
							categoryType: createdTransactionRecord.category.categoryType,
							incomeType: createdTransactionRecord.category.incomeType,
							iconName: createdTransactionRecord.category.iconName,
							colorHex: createdTransactionRecord.category.colorHex,
							createdAt: createdTransactionRecord.category.createdAt,
							updatedAt: createdTransactionRecord.category.updatedAt
						}
					: undefined,
				createdAt: createdTransactionRecord.createdAt,
				updatedAt: createdTransactionRecord.updatedAt
			};
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);
		return createdTransaction;
	}

	async updateTransaction(
		transactionId: string,
		transactionData: CreateTransactionDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity> {
		const currentUserId = await this.getResolvedUserId();

		const updatedTransaction = await prisma.$transaction(async (transactionClient) => {
			const existingTransaction = await transactionClient.transaction.findFirst({
				where: {
					id: transactionId,
					deletedAt: null,
					createdBy: currentUserId
				}
			});

			if (!existingTransaction) {
				throw new Error(`Transaksi dengan ID ${transactionId} tidak ditemukan.`);
			}

			const isUpdatingSameReceivableDisbursement =
				existingTransaction.type === 'RECEIVABLE_DISBURSEMENT' &&
				transactionData.type === 'RECEIVABLE_DISBURSEMENT' &&
				Boolean(existingTransaction.debtRecordId);

			// 1. Rollback previous financial side effects
			await this.rollbackTransactionEffects(transactionClient, currentUserId, existingTransaction, {
				preserveLinkedReceivable: isUpdatingSameReceivableDisbursement
			});

			// 2. Apply new transaction side effects
			const sourceAccount = await transactionClient.account.findFirst({
				where: {
					id: transactionData.accountId,
					deletedAt: null,
					createdBy: currentUserId
				}
			});

			if (!sourceAccount) {
				throw new Error(`Rekening dengan ID ${transactionData.accountId} tidak ditemukan.`);
			}

			let resolvedDebtRecordId: string | null;
			if (isUpdatingSameReceivableDisbursement && existingTransaction.debtRecordId) {
				const linkedReceivable = await transactionClient.debtRecord.findFirst({
					where: {
						id: existingTransaction.debtRecordId,
						deletedAt: null,
						createdBy: currentUserId
					}
				});

				if (linkedReceivable) {
					const collectedAmount = Math.max(
						0,
						Number(linkedReceivable.principalAmount) - Number(linkedReceivable.remainingAmount)
					);
					if (transactionData.amount < collectedAmount) {
						throw new Error(
							`Nominal piutang tidak boleh lebih kecil dari total yang sudah tertagih (Rp ${collectedAmount.toLocaleString('id-ID')}).`
						);
					}

					const updatedRemaining = transactionData.amount - collectedAmount;
					await transactionClient.debtRecord.update({
						where: { id: linkedReceivable.id },
						data: {
							...(transactionData.borrowerName?.trim()
								? { creditorName: transactionData.borrowerName.trim() }
								: {}),
							...(transactionData.dueDate !== undefined
								? {
										dueDate: transactionData.dueDate ? new Date(transactionData.dueDate) : null
									}
								: {}),
							principalAmount: transactionData.amount,
							remainingAmount: updatedRemaining,
							status: this.resolveDebtStatus(transactionData.amount, updatedRemaining)
						}
					});
				}

				await transactionClient.account.update({
					where: { id: transactionData.accountId },
					data: { balance: { decrement: transactionData.amount } }
				});
				resolvedDebtRecordId = existingTransaction.debtRecordId;
			} else {
				resolvedDebtRecordId = await this.applyTransactionEffects(
					transactionClient,
					currentUserId,
					transactionData
				);
			}

			// 3. Update the record
			const resolvedReceiptPath =
				receiptPath !== undefined ? receiptPath : existingTransaction.receiptPath;

			const updatedTransactionRecord = await transactionClient.transaction.update({
				where: { id: transactionId },
				data: {
					accountId: transactionData.accountId,
					toAccountId: transactionData.toAccountId || null,
					categoryId: transactionData.categoryId || null,
					debtRecordId: resolvedDebtRecordId,
					type: transactionData.type,
					amount: transactionData.amount,
					transactionDate: new Date(transactionData.transactionDate),
					description: transactionData.description,
					receiptPath: resolvedReceiptPath,
					updatedAt: new Date()
				},
				include: {
					account: true,
					category: true
				}
			});

			return {
				id: updatedTransactionRecord.id,
				accountId: updatedTransactionRecord.accountId,
				toAccountId: updatedTransactionRecord.toAccountId,
				categoryId: updatedTransactionRecord.categoryId,
				debtRecordId: updatedTransactionRecord.debtRecordId,
				type: updatedTransactionRecord.type,
				amount: Number(updatedTransactionRecord.amount),
				transactionDate: updatedTransactionRecord.transactionDate,
				description: updatedTransactionRecord.description,
				receiptPath: updatedTransactionRecord.receiptPath,
				account: {
					id: updatedTransactionRecord.account.id,
					name: updatedTransactionRecord.account.name,
					type: updatedTransactionRecord.account.type,
					balance: Number(updatedTransactionRecord.account.balance),
					accountNumber: updatedTransactionRecord.account.accountNumber,
					interestRatePa: null,
					createdAt: updatedTransactionRecord.account.createdAt,
					updatedAt: updatedTransactionRecord.account.updatedAt
				},
				category: updatedTransactionRecord.category
					? {
							id: updatedTransactionRecord.category.id,
							name: updatedTransactionRecord.category.name,
							flowType: updatedTransactionRecord.category.flowType,
							categoryType: updatedTransactionRecord.category.categoryType,
							incomeType: updatedTransactionRecord.category.incomeType,
							iconName: updatedTransactionRecord.category.iconName,
							colorHex: updatedTransactionRecord.category.colorHex,
							createdAt: updatedTransactionRecord.category.createdAt,
							updatedAt: updatedTransactionRecord.category.updatedAt
						}
					: undefined,
				createdAt: updatedTransactionRecord.createdAt,
				updatedAt: updatedTransactionRecord.updatedAt
			};
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);
		return updatedTransaction;
	}

	async deleteTransaction(transactionId: string): Promise<void> {
		const currentUserId = await this.getResolvedUserId();

		await prisma.$transaction(async (transactionClient) => {
			const targetTransaction = await transactionClient.transaction.findFirst({
				where: {
					id: transactionId,
					deletedAt: null,
					createdBy: currentUserId
				}
			});

			if (!targetTransaction) {
				return;
			}

			await this.rollbackTransactionEffects(transactionClient, currentUserId, targetTransaction);

			await transactionClient.transaction.update({
				where: { id: transactionId },
				data: { deletedAt: new Date() }
			});
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);
	}

	// Debts & Receivables
	async listDebtRecords(type?: DebtTypeEnum): Promise<DebtRecordEntity[]> {
		const currentUserId = await this.getResolvedUserId();

		const debtRecords = await prisma.debtRecord.findMany({
			where: {
				deletedAt: null,
				createdBy: currentUserId,
				...(type ? { type } : {})
			},
			orderBy: { createdAt: 'desc' }
		});

		return debtRecords.map((debtRecord) => ({
			id: debtRecord.id,
			type: debtRecord.type,
			creditorName: debtRecord.creditorName,
			principalAmount: Number(debtRecord.principalAmount),
			remainingAmount: Number(debtRecord.remainingAmount),
			dueDate: debtRecord.dueDate,
			status: debtRecord.status,
			notes: debtRecord.notes,
			createdAt: debtRecord.createdAt,
			updatedAt: debtRecord.updatedAt
		}));
	}

	async getDebtRecordById(debtId: string): Promise<DebtRecordEntity | null> {
		const currentUserId = await this.getResolvedUserId();

		const foundDebt = await prisma.debtRecord.findFirst({
			where: {
				id: debtId,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (!foundDebt) {
			return null;
		}

		return {
			id: foundDebt.id,
			type: foundDebt.type,
			creditorName: foundDebt.creditorName,
			principalAmount: Number(foundDebt.principalAmount),
			remainingAmount: Number(foundDebt.remainingAmount),
			dueDate: foundDebt.dueDate,
			status: foundDebt.status,
			notes: foundDebt.notes,
			createdAt: foundDebt.createdAt,
			updatedAt: foundDebt.updatedAt
		};
	}

	async createDebtRecord(
		debtCreationData: CreateDebtRecordDTO,
		receiptPath?: string | null
	): Promise<DebtRecordEntity> {
		const currentUserId = await this.getResolvedUserId();
		const resolvedType: DebtTypeEnum = debtCreationData.type || 'PAYABLE';

		const determinedStatus = this.resolveDebtStatus(
			debtCreationData.principalAmount,
			debtCreationData.remainingAmount
		);

		const createdRecord = await prisma.$transaction(async (transactionClient) => {
			const createdDebtRecord = await transactionClient.debtRecord.create({
				data: {
					type: resolvedType,
					creditorName: debtCreationData.creditorName,
					principalAmount: debtCreationData.principalAmount,
					remainingAmount: debtCreationData.remainingAmount,
					dueDate: debtCreationData.dueDate ? new Date(debtCreationData.dueDate) : null,
					status: determinedStatus,
					notes: debtCreationData.notes || null,
					createdBy: currentUserId
				}
			});

			if (
				resolvedType === 'RECEIVABLE' &&
				debtCreationData.recordAsTransaction &&
				debtCreationData.accountId
			) {
				const sourceAccount = await transactionClient.account.findFirst({
					where: {
						id: debtCreationData.accountId,
						deletedAt: null,
						createdBy: currentUserId
					}
				});

				if (!sourceAccount) {
					throw new Error(`Rekening dengan ID ${debtCreationData.accountId} tidak ditemukan.`);
				}

				await transactionClient.account.update({
					where: { id: sourceAccount.id },
					data: { balance: { decrement: debtCreationData.principalAmount } }
				});

				await transactionClient.transaction.create({
					data: {
						accountId: sourceAccount.id,
						debtRecordId: createdDebtRecord.id,
						type: 'RECEIVABLE_DISBURSEMENT',
						amount: debtCreationData.principalAmount,
						transactionDate: new Date(
							debtCreationData.transactionDate || new Date().toISOString().slice(0, 10)
						),
						description: `Pemberian piutang kepada ${debtCreationData.creditorName}${debtCreationData.notes ? ` (${debtCreationData.notes})` : ''}`,
						receiptPath: receiptPath || null,
						createdBy: currentUserId
					}
				});
			}

			return {
				id: createdDebtRecord.id,
				type: createdDebtRecord.type,
				creditorName: createdDebtRecord.creditorName,
				principalAmount: Number(createdDebtRecord.principalAmount),
				remainingAmount: Number(createdDebtRecord.remainingAmount),
				dueDate: createdDebtRecord.dueDate,
				status: createdDebtRecord.status,
				notes: createdDebtRecord.notes,
				createdAt: createdDebtRecord.createdAt,
				updatedAt: createdDebtRecord.updatedAt
			};
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);
		return createdRecord;
	}

	async updateDebtRecord(debtUpdateData: UpdateDebtRecordDTO): Promise<DebtRecordEntity> {
		const currentUserId = await this.getResolvedUserId();

		const targetDebt = await prisma.debtRecord.findFirst({
			where: {
				id: debtUpdateData.id,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (!targetDebt) {
			throw new Error(`Catatan utang/piutang dengan ID ${debtUpdateData.id} tidak ditemukan.`);
		}

		const determinedStatus = this.resolveDebtStatus(
			debtUpdateData.principalAmount,
			debtUpdateData.remainingAmount
		);

		const updatedDebtRecord = await prisma.debtRecord.update({
			where: { id: targetDebt.id },
			data: {
				creditorName: debtUpdateData.creditorName,
				principalAmount: debtUpdateData.principalAmount,
				remainingAmount: debtUpdateData.remainingAmount,
				dueDate: debtUpdateData.dueDate ? new Date(debtUpdateData.dueDate) : null,
				status: determinedStatus,
				notes: debtUpdateData.notes || null
			}
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);

		return {
			id: updatedDebtRecord.id,
			type: updatedDebtRecord.type,
			creditorName: updatedDebtRecord.creditorName,
			principalAmount: Number(updatedDebtRecord.principalAmount),
			remainingAmount: Number(updatedDebtRecord.remainingAmount),
			dueDate: updatedDebtRecord.dueDate,
			status: updatedDebtRecord.status,
			notes: updatedDebtRecord.notes,
			createdAt: updatedDebtRecord.createdAt,
			updatedAt: updatedDebtRecord.updatedAt
		};
	}

	async recordDebtPayment(
		paymentData: RecordDebtPaymentDTO,
		receiptPath?: string | null
	): Promise<TransactionEntity> {
		const debtRecord = await this.getDebtRecordById(paymentData.debtRecordId);
		if (!debtRecord) {
			throw new Error(
				`Catatan utang/piutang dengan ID ${paymentData.debtRecordId} tidak ditemukan.`
			);
		}

		const isReceivable = debtRecord.type === 'RECEIVABLE';
		const descriptionPrefix = isReceivable
			? `Penerimaan piutang dari ${debtRecord.creditorName}`
			: `Cicilan utang kepada ${debtRecord.creditorName}`;

		return await this.createTransaction(
			{
				type: isReceivable ? 'RECEIVABLE_PAYMENT' : 'DEBT_PAYMENT',
				amount: paymentData.paymentAmount,
				accountId: paymentData.accountId,
				debtRecordId: debtRecord.id,
				transactionDate: paymentData.paymentDate,
				description: `${descriptionPrefix}${paymentData.notes ? ` (${paymentData.notes})` : ''}`
			},
			receiptPath
		);
	}

	async deleteDebtRecord(debtId: string): Promise<void> {
		const currentUserId = await this.getResolvedUserId();

		const targetDebtRecord = await prisma.debtRecord.findFirst({
			where: {
				id: debtId,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		if (!targetDebtRecord) {
			return;
		}

		const relatedPaymentsCount = await prisma.transaction.count({
			where: {
				debtRecordId: debtId,
				deletedAt: null,
				createdBy: currentUserId
			}
		});

		const labelNoun = targetDebtRecord.type === 'RECEIVABLE' ? 'piutang' : 'utang';

		if (relatedPaymentsCount > 0) {
			throw new Error(
				`Catatan ${labelNoun} tidak dapat dihapus karena sudah memiliki ${relatedPaymentsCount} riwayat transaksi terkait. Hapus transaksi terkait terlebih dahulu.`
			);
		}

		if (Number(targetDebtRecord.remainingAmount) < Number(targetDebtRecord.principalAmount)) {
			throw new Error(
				`Catatan ${labelNoun} tidak dapat dihapus karena sudah ada pembayaran yang tercatat pada catatan ini.`
			);
		}

		await prisma.debtRecord.update({
			where: { id: debtId },
			data: { deletedAt: new Date() }
		});

		await CacheManager.invalidateUserDashboardCache(currentUserId);
	}

	// Dashboard Aggregation
	async getDashboardMetrics(periodKey: string): Promise<DashboardMetricsSummary> {
		const currentUserId = await this.getResolvedUserId();

		// 1. Fast-path: Coba baca dari Redis Cache
		const cachedMetrics = await CacheManager.getCachedDashboardMetrics<DashboardMetricsSummary>(
			currentUserId,
			periodKey
		);
		if (cachedMetrics) {
			return cachedMetrics;
		}

		const accountEntities = await this.listAccounts();

		const netWorth = accountEntities.reduce(
			(runningTotal, accountEntity) => runningTotal + accountEntity.balance,
			0
		);

		const mainAccount =
			accountEntities.find((accountEntity) => accountEntity.type === 'REGULAR') ||
			accountEntities[0];

		// Komputasi Opsi A: Suku Bunga Rata-Rata Tertimbang (Weighted Average Interest Rate)
		const savingsAccounts = accountEntities.filter(
			(accountEntity) => accountEntity.type === 'SAVINGS'
		);
		const totalSavings = savingsAccounts.reduce(
			(runningTotal, accountEntity) => runningTotal + accountEntity.balance,
			0
		);

		const interestBearingSavings = savingsAccounts.filter(
			(accountEntity) =>
				accountEntity.interestRatePa !== null &&
				accountEntity.interestRatePa !== undefined &&
				accountEntity.interestRatePa > 0
		);

		let savingsWeightedInterestRate = 0;
		if (interestBearingSavings.length > 0) {
			const interestBearingTotal = interestBearingSavings.reduce(
				(runningTotal, accountEntity) => runningTotal + accountEntity.balance,
				0
			);
			const weightedSavingsProduct = interestBearingSavings.reduce(
				(runningTotal, accountEntity) =>
					runningTotal + accountEntity.balance * (accountEntity.interestRatePa || 0),
				0
			);
			savingsWeightedInterestRate =
				interestBearingTotal > 0 ? weightedSavingsProduct / interestBearingTotal : 0;
		}

		const savingsAccountsCount = interestBearingSavings.length;

		const { startDateTime, endDateTime } = parsePeriodDateRange(periodKey);

		const monthlyTransactions = await prisma.transaction.findMany({
			where: {
				deletedAt: null,
				createdBy: currentUserId,
				transactionDate: {
					gte: startDateTime,
					lte: endDateTime
				}
			},
			select: {
				type: true,
				amount: true
			}
		});

		let monthlyIncome = 0;
		let monthlyExpense = 0;

		for (const transactionRecord of monthlyTransactions) {
			const transactionAmount = Number(transactionRecord.amount);
			if (transactionRecord.type === 'INCOME') {
				monthlyIncome += transactionAmount;
			} else if (
				transactionRecord.type === 'EXPENSE' ||
				transactionRecord.type === 'DEBT_PAYMENT'
			) {
				monthlyExpense += transactionAmount;
			}
		}

		const activeRecords = await prisma.debtRecord.findMany({
			where: {
				deletedAt: null,
				createdBy: currentUserId,
				status: { not: 'PAID' }
			}
		});

		const activeDebtRecords = activeRecords.filter((record) => record.type === 'PAYABLE');
		const activeReceivableRecords = activeRecords.filter((record) => record.type === 'RECEIVABLE');

		const totalRemainingDebt = activeDebtRecords.reduce(
			(runningTotal, debtRecord) => runningTotal + Number(debtRecord.remainingAmount),
			0
		);
		const totalRemainingReceivable = activeReceivableRecords.reduce(
			(runningTotal, receivableRecord) => runningTotal + Number(receivableRecord.remainingAmount),
			0
		);

		const recentTransactionRecords = await prisma.transaction.findMany({
			where: {
				deletedAt: null,
				createdBy: currentUserId,
				transactionDate: {
					gte: startDateTime,
					lte: endDateTime
				}
			},
			include: {
				account: true,
				category: true
			},
			orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
			take: 10
		});

		const recentTransactions: TransactionEntity[] = recentTransactionRecords.map(
			(transactionRecord) => ({
				id: transactionRecord.id,
				accountId: transactionRecord.accountId,
				toAccountId: transactionRecord.toAccountId,
				categoryId: transactionRecord.categoryId,
				debtRecordId: transactionRecord.debtRecordId,
				type: transactionRecord.type,
				amount: Number(transactionRecord.amount),
				transactionDate: transactionRecord.transactionDate,
				description: transactionRecord.description,
				receiptPath: transactionRecord.receiptPath,
				account: {
					id: transactionRecord.account.id,
					name: transactionRecord.account.name,
					type: transactionRecord.account.type,
					balance: Number(transactionRecord.account.balance),
					accountNumber: transactionRecord.account.accountNumber,
					interestRatePa: transactionRecord.account.interestRatePa
						? Number(transactionRecord.account.interestRatePa)
						: null,
					createdAt: transactionRecord.account.createdAt,
					updatedAt: transactionRecord.account.updatedAt
				},
				category: transactionRecord.category
					? {
							id: transactionRecord.category.id,
							name: transactionRecord.category.name,
							flowType: transactionRecord.category.flowType,
							categoryType: transactionRecord.category.categoryType,
							incomeType: transactionRecord.category.incomeType,
							iconName: transactionRecord.category.iconName,
							colorHex: transactionRecord.category.colorHex,
							createdAt: transactionRecord.category.createdAt,
							updatedAt: transactionRecord.category.updatedAt
						}
					: undefined,
				createdAt: transactionRecord.createdAt,
				updatedAt: transactionRecord.updatedAt
			})
		);

		const resolvedBudgetPeriod = await prisma.budgetPeriod.findFirst({
			where: {
				periodKey,
				deletedAt: null,
				createdBy: currentUserId
			},
			include: {
				autoSweepAccount: true
			}
		});

		const autoSweepTargetAccountName = resolvedBudgetPeriod?.autoSweepAccount?.name || null;
		const budgetAllocations = await this.listBudgetAllocations(periodKey);

		const totalInvestments = accountEntities
			.filter((accountEntity) => accountEntity.type === 'INVESTMENT')
			.reduce((runningTotal, accountEntity) => runningTotal + accountEntity.balance, 0);

		const mappedActiveDebts = activeDebtRecords.map((debtRecord) => ({
			type: debtRecord.type,
			status: debtRecord.status,
			remainingAmount: Number(debtRecord.remainingAmount),
			dueDate: debtRecord.dueDate
		}));

		const safeToSpendMetrics = computeSafeToSpend(
			accountEntities,
			budgetAllocations,
			mappedActiveDebts,
			endDateTime
		);

		const mandatoryMonthlyBaseline = budgetAllocations
			.filter((allocationItem) => allocationItem.category?.categoryType === 'MANDATORY')
			.reduce((runningTotal, allocationItem) => runningTotal + allocationItem.allocatedAmount, 0);

		const emergencyRunway = computeEmergencyFundRunway(
			totalSavings,
			mandatoryMonthlyBaseline > 0 ? mandatoryMonthlyBaseline : monthlyExpense
		);

		const compiledDashboardSummary: DashboardMetricsSummary = {
			netWorth,
			monthlyIncome,
			monthlyExpense,
			monthlySurplus: monthlyIncome - monthlyExpense,
			mainAccountBalance: mainAccount ? mainAccount.balance : 0,
			totalSavings,
			totalInvestments,
			savingsWeightedInterestRate,
			savingsAccountsCount,
			activeDebtsCount: activeDebtRecords.length,
			totalRemainingDebt,
			activeReceivablesCount: activeReceivableRecords.length,
			totalRemainingReceivable,
			safeToSpend: safeToSpendMetrics.safeToSpend,
			remainingMandatoryBudget: safeToSpendMetrics.remainingMandatoryBudget,
			upcomingDebtDue: safeToSpendMetrics.upcomingDebtDue,
			emergencyRunwayMonths: emergencyRunway.runwayMonths,
			autoSweepTargetAccountName,
			recentTransactions,
			budgetAllocations
		};

		// 2. Simpan ke Redis Cache (TTL 5 Menit)
		await CacheManager.setCachedDashboardMetrics(
			currentUserId,
			periodKey,
			compiledDashboardSummary
		);

		return compiledDashboardSummary;
	}

	async getMonthlyAnalytics(filter: AnalyticsQueryFilterDTO): Promise<MonthlyAnalyticsSummary> {
		const currentUserId = await this.getResolvedUserId();
		const periodKey = filter.periodKey || getCurrentPeriodKey();
		const selectedAccountId = filter.accountId || 'ALL';
		const compareMode = filter.compareMode || 'MOM';
		const trendMonths = filter.trendMonths || 6;

		const cacheKey = `cache:analytics:${currentUserId}:${periodKey}:${selectedAccountId}:${compareMode}:${trendMonths}`;
		const cachedAnalytics =
			await CacheManager.getCachedAnalytics<MonthlyAnalyticsSummary>(cacheKey);
		if (cachedAnalytics) {
			return cachedAnalytics;
		}

		const trendPeriodKeys = getRecentPeriodKeys(periodKey, trendMonths);
		const earliestTrendKey = trendPeriodKeys[0];
		const earliestComparisonKey =
			compareMode === 'AVG_3M' ? shiftPeriodKey(periodKey, -3) : shiftPeriodKey(periodKey, -1);

		const selectedRange = getLocalPeriodDateRange(periodKey);
		const trendRange = getLocalPeriodDateRange(earliestTrendKey);
		const comparisonRange = getLocalPeriodDateRange(earliestComparisonKey);

		const { year, month } = parsePeriodKey(periodKey);
		const daysInMonth = getDaysInPeriod(periodKey);
		const accrualStartDate = new Date(Date.UTC(year, month - 1, 1));
		const accrualEndDate = new Date(Date.UTC(year, month - 1, daysInMonth));

		const isScopedToAccount = selectedAccountId !== 'ALL';

		const [
			accounts,
			categories,
			budgetPeriod,
			availablePeriodRows,
			monthlyTrendRows,
			windowTransactions,
			savingsInterestRows
		] = await Promise.all([
			this.listAccounts(),
			this.listBudgetCategories(),
			this.getBudgetPeriodByKey(periodKey),
			isScopedToAccount
				? prisma.$queryRaw<Array<{ period_key: string }>>`
					SELECT DISTINCT to_char("transaction_date" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS period_key
					FROM "transactions"
					WHERE "created_by" = ${currentUserId}
						AND "deleted_at" IS NULL
						AND ("account_id" = ${selectedAccountId} OR "to_account_id" = ${selectedAccountId})
					ORDER BY period_key DESC
				`
				: prisma.$queryRaw<Array<{ period_key: string }>>`
					SELECT DISTINCT to_char("transaction_date" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS period_key
					FROM "transactions"
					WHERE "created_by" = ${currentUserId}
						AND "deleted_at" IS NULL
					ORDER BY period_key DESC
				`,
			isScopedToAccount
				? prisma.$queryRaw<
						Array<{
							period_key: string;
							type: TransactionTypeEnum;
							total_amount: Prisma.Decimal | number | string;
							tx_count: number | bigint;
						}>
					>`
					SELECT
						to_char("transaction_date" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS period_key,
						"type"::text AS type,
						COALESCE(SUM("amount"), 0) AS total_amount,
						COUNT(*)::int AS tx_count
					FROM "transactions"
					WHERE "created_by" = ${currentUserId}
						AND "deleted_at" IS NULL
						AND "transaction_date" >= ${trendRange.startDateTime}
						AND "transaction_date" <= ${selectedRange.endDateTime}
						AND ("account_id" = ${selectedAccountId} OR "to_account_id" = ${selectedAccountId})
					GROUP BY 1, 2
				`
				: prisma.$queryRaw<
						Array<{
							period_key: string;
							type: TransactionTypeEnum;
							total_amount: Prisma.Decimal | number | string;
							tx_count: number | bigint;
						}>
					>`
					SELECT
						to_char("transaction_date" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS period_key,
						"type"::text AS type,
						COALESCE(SUM("amount"), 0) AS total_amount,
						COUNT(*)::int AS tx_count
					FROM "transactions"
					WHERE "created_by" = ${currentUserId}
						AND "deleted_at" IS NULL
						AND "transaction_date" >= ${trendRange.startDateTime}
						AND "transaction_date" <= ${selectedRange.endDateTime}
					GROUP BY 1, 2
				`,
			prisma.transaction.findMany({
				where: {
					deletedAt: null,
					createdBy: currentUserId,
					transactionDate: {
						gte: comparisonRange.startDateTime,
						lte: selectedRange.endDateTime
					},
					...(isScopedToAccount
						? {
								OR: [{ accountId: selectedAccountId }, { toAccountId: selectedAccountId }]
							}
						: {})
				},
				select: {
					id: true,
					accountId: true,
					toAccountId: true,
					categoryId: true,
					debtRecordId: true,
					type: true,
					amount: true,
					transactionDate: true,
					description: true,
					receiptPath: true,
					createdAt: true,
					updatedAt: true
				},
				orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }]
			}),
			prisma.savingsInterestAccrual.groupBy({
				by: ['accountId'],
				where: {
					accrualDate: {
						gte: accrualStartDate,
						lte: accrualEndDate
					}
				},
				_sum: {
					accruedGross: true
				}
			})
		]);

		const budgetAllocations = budgetPeriod ? await this.listBudgetAllocations(budgetPeriod.id) : [];

		const accountMap = new Map(accounts.map((acc) => [acc.id, acc]));
		const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));

		const hydratedTransactions: TransactionEntity[] = windowTransactions.map((tx) => ({
			id: tx.id,
			accountId: tx.accountId,
			toAccountId: tx.toAccountId,
			categoryId: tx.categoryId,
			debtRecordId: tx.debtRecordId,
			type: tx.type,
			amount: Number(tx.amount),
			transactionDate: tx.transactionDate,
			description: tx.description,
			receiptPath: tx.receiptPath,
			account: accountMap.get(tx.accountId),
			category: tx.categoryId ? categoryMap.get(tx.categoryId) : undefined,
			createdAt: tx.createdAt,
			updatedAt: tx.updatedAt
		}));

		const savingsInterestByAccount = new Map<string, number>();
		for (const row of savingsInterestRows) {
			if (accountMap.has(row.accountId)) {
				savingsInterestByAccount.set(row.accountId, Number(row._sum.accruedGross || 0));
			}
		}

		const compiledAnalytics = buildMonthlyAnalyticsFromEntities({
			periodKey,
			selectedAccountId,
			compareMode,
			trendMonths,
			transactions: hydratedTransactions,
			accounts,
			categories,
			budgetPeriod,
			budgetAllocations,
			savingsInterestByAccount
		});

		// Hydrate full SQL-aggregated monthlyTrend & availablePeriods
		const trendBuckets = new Map<string, Record<TransactionTypeEnum, number> & { count: number }>();
		for (const pk of trendPeriodKeys) {
			trendBuckets.set(pk, {
				INCOME: 0,
				EXPENSE: 0,
				TRANSFER: 0,
				DEBT_PAYMENT: 0,
				RECEIVABLE_DISBURSEMENT: 0,
				RECEIVABLE_PAYMENT: 0,
				count: 0
			});
		}

		for (const row of monthlyTrendRows) {
			const bucket = trendBuckets.get(row.period_key);
			if (!bucket) continue;
			const amountVal = Number(row.total_amount || 0);
			const countVal = Number(row.tx_count || 0);
			if (row.type in bucket) {
				bucket[row.type] += amountVal;
			}
			bucket.count += countVal;
		}

		const sqlMonthlyTrend: AnalyticsMonthlyTrendPoint[] = trendPeriodKeys.map((pk) => {
			const b = trendBuckets.get(pk)!;
			return {
				periodKey: pk,
				label: formatPeriodLabelIndonesian(pk, true),
				income: b.INCOME,
				expense: b.EXPENSE,
				operatingSurplus: b.INCOME - b.EXPENSE,
				transferVolume: b.TRANSFER,
				debtPayment: b.DEBT_PAYMENT,
				receivableDisbursement: b.RECEIVABLE_DISBURSEMENT,
				receivablePayment: b.RECEIVABLE_PAYMENT,
				netCashflow:
					b.INCOME +
					b.RECEIVABLE_PAYMENT -
					(b.EXPENSE + b.DEBT_PAYMENT + b.RECEIVABLE_DISBURSEMENT),
				transactionCount: b.count
			};
		});

		compiledAnalytics.monthlyTrend = sqlMonthlyTrend;
		compiledAnalytics.availablePeriods = availablePeriodRows.map((r) => r.period_key);

		await CacheManager.setCachedAnalytics(cacheKey, compiledAnalytics);
		return compiledAnalytics;
	}
}
