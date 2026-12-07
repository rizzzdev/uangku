import type { z } from 'zod';
import type {
	createAccountSchema,
	updateAccountSchema,
	createBudgetAllocationSchema,
	createBudgetCategorySchema,
	createBudgetPeriodSchema,
	createDebtRecordSchema,
	updateDebtRecordSchema,
	createTransactionSchema,
	recordDebtPaymentSchema,
	updateBudgetCategorySchema
} from './validator';

export type CreateTransactionDTO = z.infer<typeof createTransactionSchema>;
export type CreateAccountDTO = z.infer<typeof createAccountSchema>;
export type UpdateAccountDTO = z.infer<typeof updateAccountSchema>;
export type CreateBudgetPeriodDTO = z.infer<typeof createBudgetPeriodSchema>;
export type CreateBudgetAllocationDTO = z.infer<typeof createBudgetAllocationSchema>;
export type CreateDebtRecordDTO = z.infer<typeof createDebtRecordSchema>;
export type UpdateDebtRecordDTO = z.infer<typeof updateDebtRecordSchema>;
export type RecordDebtPaymentDTO = z.infer<typeof recordDebtPaymentSchema>;
export type CreateBudgetCategoryDTO = z.infer<typeof createBudgetCategorySchema>;
export type UpdateBudgetCategoryDTO = z.infer<typeof updateBudgetCategorySchema>;

export interface TransactionFilterDTO {
	periodMonth?: string; // Format: "YYYY-MM"
	type?: string;
	categoryId?: string;
	accountId?: string;
	searchQuery?: string;
	page?: number;
	limit?: number;
}

export interface PaginatedResult<T> {
	data: T[];
	totalRecords: number;
	currentPage: number;
	recordsPerPage: number;
}

export interface AnalyticsQueryFilterDTO {
	periodKey: string; // Format: "YYYY-MM"
	accountId?: string; // "ALL" or specific account UUID
	compareMode?: 'MOM' | 'AVG_3M';
	trendMonths?: 6 | 12;
}
