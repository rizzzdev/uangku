import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';
import { validateFormData } from '#lib/utils/validation';
import {
	createBudgetPeriodSchema,
	createBudgetAllocationSchema,
	deleteBudgetAllocationSchema
} from '#lib/modules/financial/validator';

export const load: PageServerLoad = async ({ url }) => {
	const allPeriods = await container.financialService.getBudgetPeriods();
	const currentDate = new Date();
	const defaultPeriodKey =
		allPeriods[0]?.periodKey ||
		`${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
	const selectedPeriodKey = url.searchParams.get('period') || defaultPeriodKey;
	const currentPeriod = await container.financialService.getBudgetPeriodByKey(selectedPeriodKey);

	const allocations = currentPeriod
		? await container.financialService.getBudgetAllocations(currentPeriod.id)
		: [];
	const categories = await container.financialService.getBudgetCategories('EXPENSE');
	const financialAccounts = await container.financialService.getAccounts();

	// Realized financial metrics for this period
	const periodMetrics = await container.financialService.getDashboardMetrics(selectedPeriodKey);
	const realizedIncome = periodMetrics.monthlyIncome;
	const realizedExpense = periodMetrics.monthlyExpense;

	const totalAllocated = allocations.reduce(
		(runningSum, allocationItem) => runningSum + allocationItem.allocatedAmount,
		0
	);
	const totalSpentInAllocations = allocations.reduce(
		(runningSum, allocationItem) => runningSum + (allocationItem.spentAmount || 0),
		0
	);
	const totalTargetIncome = currentPeriod
		? currentPeriod.targetIncomeFix + currentPeriod.targetIncomePot
		: 0;

	// Liquid operating cash: available funds in operational and cash accounts (excludes locked savings)
	const liquidOperatingCash = financialAccounts
		.filter((accountItem) => accountItem.type === 'REGULAR' || accountItem.type === 'CASH')
		.reduce((runningTotal, accountItem) => runningTotal + accountItem.balance, 0);

	// Net balance: Realized income minus total planned budget allocations
	const netAllocationBalance = realizedIncome - totalAllocated;
	// Net cashflow: Realized income minus actual realized expenses
	const cashflowBalance = realizedIncome - realizedExpense;

	return {
		allPeriods,
		currentPeriod,
		allocations,
		categories,
		financialAccounts,
		selectedPeriodKey,
		summary: {
			realizedIncome,
			realizedExpense,
			liquidOperatingCash,
			totalAllocated,
			totalSpentInAllocations,
			totalTargetIncome,
			netAllocationBalance,
			cashflowBalance
		}
	};
};

export const actions: Actions = {
	createPeriod: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(createBudgetPeriodSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.createBudgetPeriod(validationResult.data);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal membuat periode anggaran.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	setAllocation: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(createBudgetAllocationSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.setBudgetAllocation(validationResult.data);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error
					? caughtError.message
					: 'Gagal menetapkan alokasi anggaran.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	deleteAllocation: async ({ request }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(deleteBudgetAllocationSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.financialService.deleteBudgetAllocation(validationResult.data.allocationId);
			return { success: true };
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error
					? caughtError.message
					: 'Gagal menghapus alokasi anggaran.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	copyFromPreviousPeriod: async ({ request }) => {
		const formData = await request.formData();
		const targetPeriodKey = String(formData.get('targetPeriodKey') || '').trim();
		const sourcePeriodKey = String(formData.get('sourcePeriodKey') || '').trim() || undefined;

		if (!targetPeriodKey) {
			return fail(400, { errorMessage: 'Kunci periode target tidak valid.' });
		}

		try {
			const copyResult = await container.financialService.copyBudgetFromPreviousPeriod(
				targetPeriodKey,
				sourcePeriodKey
			);
			return {
				success: true,
				copiedMessage: `Berhasil menyalin ${copyResult.copiedAllocationsCount} pos anggaran ke periode ${copyResult.createdPeriod.periodKey}.`
			};
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error
					? caughtError.message
					: 'Gagal menyalin anggaran periode sebelumnya.';
			return fail(400, { errorMessage: displayMessage });
		}
	}
};
