import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';
import { validateFormData } from '#lib/utils/validation';
import {
	createAccountSchema,
	updateAccountFormSchema,
	deleteAccountSchema
} from '#lib/modules/financial/validator';

export const load: PageServerLoad = async () => {
	const financialAccounts = await container.financialService.getAccounts();
	const incomeCategories = await container.financialService.getBudgetCategories('INCOME');
	const totalBalance = financialAccounts.reduce(
		(runningSum, currentAccount) => runningSum + currentAccount.balance,
		0
	);

	return {
		financialAccounts,
		incomeCategories,
		totalBalance
	};
};

export const actions: Actions = {
	createAccount: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(createAccountSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.createAccount(validationResult.data);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal membuat rekening.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	updateAccount: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(updateAccountFormSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.updateAccount({
				id: validationResult.data.accountId,
				name: validationResult.data.name,
				type: validationResult.data.type,
				balance: validationResult.data.balance,
				accountNumber: validationResult.data.accountNumber ?? null,
				interestRatePa: validationResult.data.interestRatePa ?? null,
				interestCategoryId: validationResult.data.interestCategoryId ?? null
			});
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal memperbarui rekening.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	deleteAccount: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(deleteAccountSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.deleteAccount(validationResult.data.accountId);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal menghapus rekening.';
			return fail(400, { errorMessage: displayMessage });
		}
	}
};
