import type { RequestHandler } from './$types';
import { container } from '#lib/container';
import { userContextStorage } from '#lib/server/context';
import { buildAccountBackupPayload } from '#lib/modules/reports/export-helper';

export const GET: RequestHandler = async ({ locals }) => {
	const currentUser = locals.user;
	if (!currentUser) {
		return new Response(JSON.stringify({ error: 'Unauthorized' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json' }
		});
	}

	const [accounts, categories, budgetPeriods, transactionsResult, payables, receivables] =
		await userContextStorage.run({ userId: currentUser.id }, () =>
			Promise.all([
				container.financialService.getAccounts(),
				container.financialService.getBudgetCategories(),
				container.financialService.getBudgetPeriods(),
				container.financialService.getTransactions({ page: 1, limit: 10000 }),
				container.financialService.getDebtRecords('PAYABLE'),
				container.financialService.getDebtRecords('RECEIVABLE')
			])
		);

	const payload = buildAccountBackupPayload({
		accounts,
		categories,
		budgetPeriods,
		transactions: transactionsResult.data,
		debts: [...payables, ...receivables]
	});

	const dateTag = new Date().toISOString().slice(0, 10);
	return new Response(JSON.stringify(payload, null, 2), {
		status: 200,
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			'Content-Disposition': `attachment; filename="uangku-backup-${dateTag}.json"`
		}
	});
};
