import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { container } from '#lib/container';
import { userContextStorage } from '#lib/server/context';
import type { TransactionTypeEnum } from '#lib/modules/financial/types';

export const POST: RequestHandler = async ({ locals, request }) => {
	const currentUser = locals.user;
	if (!currentUser) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const body = (await request.json()) as {
		accountId: string;
		items: Array<{
			transactionDate: string;
			type: TransactionTypeEnum;
			amount: number;
			description: string;
			categoryId?: string | null;
		}>;
	};

	if (!body.accountId || !Array.isArray(body.items) || body.items.length === 0) {
		return json({ error: 'Rekening dan daftar transaksi wajib diisi.' }, { status: 400 });
	}

	let importedCount = 0;
	await userContextStorage.run({ userId: currentUser.id }, async () => {
		for (const item of body.items) {
			await container.financialService.createTransaction({
				accountId: body.accountId,
				categoryId: item.categoryId || null,
				type: item.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
				amount: item.amount,
				transactionDate: item.transactionDate.slice(0, 10),
				description: item.description
			});
			importedCount++;
		}
	});

	return json({ importedCount });
};
