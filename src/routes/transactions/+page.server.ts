import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';
import { getCurrentPeriodKey } from '#lib/utils/date';
import { validateFormData } from '#lib/utils/validation';
import {
	createTransactionSchema,
	updateTransactionSchema,
	deleteTransactionSchema
} from '#lib/modules/financial/validator';

export const load: PageServerLoad = async ({ url }) => {
	const periodMonth = url.searchParams.get('month') || getCurrentPeriodKey();
	const typeFilter = url.searchParams.get('type') || 'ALL';
	const categoryFilter = url.searchParams.get('categoryId') || 'ALL';
	const accountFilter = url.searchParams.get('accountId') || 'ALL';
	const searchQuery = url.searchParams.get('q') || '';
	const currentPage = parseInt(url.searchParams.get('page') || '1', 10);

	const paginatedResult = await container.financialService.getTransactions({
		periodMonth,
		type: typeFilter,
		categoryId: categoryFilter,
		accountId: accountFilter,
		searchQuery,
		page: currentPage,
		limit: 20
	});

	const financialAccounts = await container.financialService.getAccounts();
	const budgetCategories = await container.financialService.getBudgetCategories();
	const debtRecords = await container.financialService.getDebtRecords();

	return {
		transactionsData: paginatedResult,
		financialAccounts,
		budgetCategories,
		debtRecords,
		activeFilters: {
			periodMonth,
			typeFilter,
			categoryFilter,
			accountFilter,
			searchQuery,
			currentPage
		}
	};
};

export const actions: Actions = {
	create: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(createTransactionSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		const receiptFile = formData.get('receipt') as File | null;
		let receiptPath: string | null = null;
		if (receiptFile && receiptFile.size > 0) {
			const fileBuffer = Buffer.from(await receiptFile.arrayBuffer());
			const storedMetadata = await container.fileStorageService.uploadReceipt(
				fileBuffer,
				receiptFile.name,
				receiptFile.type || 'image/webp'
			);
			receiptPath = storedMetadata.publicUrl;
		}

		try {
			await container.financialService.createTransaction(
				{
					type: validationResult.data.type,
					amount: validationResult.data.amount,
					accountId: validationResult.data.accountId,
					toAccountId: validationResult.data.toAccountId ?? null,
					categoryId: validationResult.data.categoryId ?? null,
					debtRecordId: validationResult.data.debtRecordId ?? null,
					borrowerName: validationResult.data.borrowerName ?? null,
					dueDate: validationResult.data.dueDate ?? null,
					transactionDate: validationResult.data.transactionDate,
					description: validationResult.data.description
				},
				receiptPath
			);

			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal menyimpan transaksi.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	update: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(updateTransactionSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		const receiptFile = formData.get('receipt') as File | null;
		let uploadedReceiptPath: string | null | undefined = undefined;
		if (receiptFile && receiptFile.size > 0) {
			const fileBuffer = Buffer.from(await receiptFile.arrayBuffer());
			const storedMetadata = await container.fileStorageService.uploadReceipt(
				fileBuffer,
				receiptFile.name,
				receiptFile.type || 'image/webp'
			);
			uploadedReceiptPath = storedMetadata.publicUrl;
		}

		try {
			await container.financialService.updateTransaction(
				validationResult.data.transactionId,
				{
					type: validationResult.data.type,
					amount: validationResult.data.amount,
					accountId: validationResult.data.accountId,
					toAccountId: validationResult.data.toAccountId ?? null,
					categoryId: validationResult.data.categoryId ?? null,
					debtRecordId: validationResult.data.debtRecordId ?? null,
					borrowerName: validationResult.data.borrowerName ?? null,
					dueDate: validationResult.data.dueDate ?? null,
					transactionDate: validationResult.data.transactionDate,
					description: validationResult.data.description
				},
				uploadedReceiptPath
			);

			return { success: true };
		} catch (caughtExecutionError) {
			const caughtErrorMessage =
				caughtExecutionError instanceof Error
					? caughtExecutionError.message
					: 'Gagal memperbarui transaksi.';
			return fail(400, { errorMessage: caughtErrorMessage });
		}
	},

	delete: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(deleteTransactionSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.deleteTransaction(validationResult.data.transactionId);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal menghapus transaksi.';
			return fail(400, { errorMessage: displayMessage });
		}
	}
};
