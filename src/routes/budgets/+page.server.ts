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
	const selectedPeriodKey =
		url.searchParams.get('period') || allPeriods[0]?.periodKey || '2026-11';
	const currentPeriod =
		(await container.financialService.getBudgetPeriodByKey(selectedPeriodKey)) || allPeriods[0];

	const allocations = await container.financialService.getBudgetAllocations(
		currentPeriod ? currentPeriod.id : selectedPeriodKey
	);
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
	}
};
