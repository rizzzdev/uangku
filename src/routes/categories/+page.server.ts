import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';
import { validateFormData } from '#lib/utils/validation';
import {
	createBudgetCategorySchema,
	updateBudgetCategoryFormSchema,
	deleteBudgetCategorySchema
} from '#lib/modules/financial/validator';

export const load: PageServerLoad = async () => {
	const allCategories = await container.financialService.getBudgetCategories();

	const expenseCategories = allCategories.filter(
		(categoryItem) => categoryItem.flowType === 'EXPENSE'
	);
	const incomeCategories = allCategories.filter(
		(categoryItem) => categoryItem.flowType === 'INCOME'
	);

	return {
		categories: allCategories,
		expenseCount: expenseCategories.length,
		incomeCount: incomeCategories.length
	};
};

export const actions: Actions = {
	create: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(createBudgetCategorySchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.createBudgetCategory(validationResult.data);
			return { success: true, message: 'Kategori berhasil ditambahkan.' };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal menambahkan kategori.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	update: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(updateBudgetCategoryFormSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.updateBudgetCategory(validationResult.data.id, {
				name: validationResult.data.name,
				flowType: validationResult.data.flowType,
				categoryType: validationResult.data.categoryType,
				incomeType: validationResult.data.incomeType,
				iconName: validationResult.data.iconName,
				colorHex: validationResult.data.colorHex
			});

			return { success: true, message: 'Kategori berhasil diperbarui.' };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal memperbarui kategori.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	delete: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(deleteBudgetCategorySchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.deleteBudgetCategory(validationResult.data.id);
			return { success: true, message: 'Kategori berhasil dihapus.' };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal menghapus kategori.';
			return fail(400, { errorMessage: displayMessage });
		}
	}
};
