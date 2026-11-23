import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';

export const load: PageServerLoad = async ({ url }) => {
	const periodMonth = url.searchParams.get('month') || '2026-11';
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
		const type = String(formData.get('type') || 'EXPENSE');
		const amount = parseFloat(String(formData.get('amount') || '0'));
		const accountId = String(formData.get('accountId') || '');
		const toAccountId = formData.get('toAccountId') ? String(formData.get('toAccountId')) : null;
		const categoryId = formData.get('categoryId') ? String(formData.get('categoryId')) : null;
		const debtRecordId = formData.get('debtRecordId') ? String(formData.get('debtRecordId')) : null;
		const description = String(formData.get('description') || '').trim();
		const transactionDate = String(
			formData.get('transactionDate') || new Date().toISOString().slice(0, 10)
		);
		const receiptFile = formData.get('receipt') as File | null;

		if (!amount || amount <= 0) {
			return fail(400, { errorMessage: 'Nominal transaksi harus lebih besar dari 0.' });
		}
		if (!description || description.length < 3) {
			return fail(400, { errorMessage: 'Keterangan transaksi minimal 3 karakter.' });
		}
		if (!accountId) {
			return fail(400, { errorMessage: 'Rekening asal wajib dipilih.' });
		}

		let receiptPath: string | null = null;
		if (receiptFile && receiptFile.size > 0) {
			const buffer = Buffer.from(await receiptFile.arrayBuffer());
			const storedMeta = await container.fileStorageService.uploadReceipt(
				buffer,
				receiptFile.name,
				receiptFile.type || 'image/webp'
			);
			receiptPath = storedMeta.publicUrl;
		}

		try {
			await container.financialService.createTransaction(
				{
					type: type as 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'DEBT_PAYMENT',
					amount,
					accountId,
					toAccountId,
					categoryId,
					debtRecordId,
					transactionDate,
					description
				},
				receiptPath
			);

			return { success: true };
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Gagal menyimpan transaksi.';
			return fail(400, { errorMessage: message });
		}
	},

	update: async ({ request }) => {
		const formData = await request.formData();
		const transactionId = String(formData.get('transactionId') || '');
		const transactionType = String(formData.get('type') || 'EXPENSE');
		const transactionAmount = parseFloat(String(formData.get('amount') || '0'));
		const sourceAccountId = String(formData.get('accountId') || '');
		const destinationAccountId = formData.get('toAccountId')
			? String(formData.get('toAccountId'))
			: null;
		const budgetCategoryId = formData.get('categoryId') ? String(formData.get('categoryId')) : null;
		const associatedDebtRecordId = formData.get('debtRecordId')
			? String(formData.get('debtRecordId'))
			: null;
		const transactionDescription = String(formData.get('description') || '').trim();
		const formattedTransactionDate = String(
			formData.get('transactionDate') || new Date().toISOString().slice(0, 10)
		);
		const receiptFile = formData.get('receipt') as File | null;

		if (!transactionId) {
			return fail(400, { errorMessage: 'ID transaksi tidak valid.' });
		}
		if (!transactionAmount || transactionAmount <= 0) {
			return fail(400, { errorMessage: 'Nominal transaksi harus lebih besar dari 0.' });
		}
		if (!transactionDescription || transactionDescription.length < 3) {
			return fail(400, { errorMessage: 'Keterangan transaksi minimal 3 karakter.' });
		}
		if (!sourceAccountId) {
			return fail(400, { errorMessage: 'Rekening asal wajib dipilih.' });
		}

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
				transactionId,
				{
					type: transactionType as 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'DEBT_PAYMENT',
					amount: transactionAmount,
					accountId: sourceAccountId,
					toAccountId: destinationAccountId,
					categoryId: budgetCategoryId,
					debtRecordId: associatedDebtRecordId,
					transactionDate: formattedTransactionDate,
					description: transactionDescription
				},
				uploadedReceiptPath
			);

			return { success: true };
		} catch (executionError) {
			const caughtErrorMessage =
				executionError instanceof Error ? executionError.message : 'Gagal memperbarui transaksi.';
			return fail(400, { errorMessage: caughtErrorMessage });
		}
	},

	delete: async ({ request }) => {
		const formData = await request.formData();
		const transactionId = String(formData.get('transactionId') || '');

		if (!transactionId) {
			return fail(400, { errorMessage: 'ID transaksi tidak valid.' });
		}

		await container.financialService.deleteTransaction(transactionId);
		return { success: true };
	}
};
