import type { RequestHandler } from './$types';
import { container } from '#lib/container';
import { userContextStorage } from '#lib/server/context';
import { formatTransactionsToCsv } from '#lib/modules/reports/export-helper';
import type { TransactionTypeEnum } from '#lib/modules/financial/types';

export const GET: RequestHandler = async ({ locals, url }) => {
	const currentUser = locals.user;
	if (!currentUser) {
		return new Response(JSON.stringify({ error: 'Unauthorized' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json' }
		});
	}

	const format = url.searchParams.get('format') === 'json' ? 'json' : 'csv';
	const periodMonth = url.searchParams.get('month') || undefined;
	const typeParam = url.searchParams.get('type') || undefined;
	const categoryId = url.searchParams.get('categoryId') || undefined;
	const accountId = url.searchParams.get('accountId') || undefined;
	const searchQuery = url.searchParams.get('q') || undefined;

	const result = await userContextStorage.run({ userId: currentUser.id }, () =>
		container.financialService.getTransactions({
			periodMonth,
			type: typeParam && typeParam !== 'ALL' ? (typeParam as TransactionTypeEnum) : undefined,
			categoryId: categoryId && categoryId !== 'ALL' ? categoryId : undefined,
			accountId: accountId && accountId !== 'ALL' ? accountId : undefined,
			searchQuery,
			page: 1,
			limit: 5000
		})
	);

	const fileSuffix = periodMonth || new Date().toISOString().slice(0, 10);

	if (format === 'json') {
		return new Response(JSON.stringify(result.data, null, 2), {
			status: 200,
			headers: {
				'Content-Type': 'application/json; charset=utf-8',
				'Content-Disposition': `attachment; filename="uangku-transaksi-${fileSuffix}.json"`
			}
		});
	}

	const csvContent = formatTransactionsToCsv(result.data);
	return new Response(csvContent, {
		status: 200,
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="uangku-transaksi-${fileSuffix}.csv"`
		}
	});
};
