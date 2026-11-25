import type { LayoutServerLoad } from './$types';
import { container } from '#lib/container';

export const load: LayoutServerLoad = async ({ locals }) => {
	const currentSession = locals.session;

	// If user is not authenticated (e.g. on /auth/login or /auth/register), return empty options
	if (!currentSession) {
		return {
			currentUserSession: null,
			accountOptions: [],
			categoryOptions: [],
			debtOptions: [],
			receivableOptions: []
		};
	}

	const financialAccounts = await container.financialService.getAccounts();
	const budgetCategories = await container.financialService.getBudgetCategories();
	const debtRecords = await container.financialService.getDebtRecords();

	return {
		currentUserSession: currentSession,
		accountOptions: financialAccounts.map((account) => ({
			value: account.id,
			label: `${account.name} (Rp ${account.balance.toLocaleString('id-ID')})`
		})),
		categoryOptions: budgetCategories.map((category) => ({
			value: category.id,
			label: category.name,
			flowType: category.flowType
		})),
		debtOptions: debtRecords
			.filter((debtRecord) => debtRecord.type !== 'RECEIVABLE' && debtRecord.status !== 'PAID')
			.map((debtRecord) => ({
				value: debtRecord.id,
				label: `${debtRecord.creditorName} (Sisa: Rp ${debtRecord.remainingAmount.toLocaleString('id-ID')})`
			})),
		receivableOptions: debtRecords
			.filter((debtRecord) => debtRecord.type === 'RECEIVABLE' && debtRecord.status !== 'PAID')
			.map((debtRecord) => ({
				value: debtRecord.id,
				label: `${debtRecord.creditorName} (Sisa: Rp ${debtRecord.remainingAmount.toLocaleString('id-ID')})`
			}))
	};
};
