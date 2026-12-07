import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { prisma } from '#lib/db';
import { container } from '#lib/container';
import { userContextStorage } from '#lib/server/context';
import { summarizeSubscriptions } from '#lib/modules/financial/recurring-helper';
import type { RecurrenceFrequencyEnum, RecurringTransactionEntity } from '#lib/modules/financial/types';

export const load: PageServerLoad = async ({ locals }) => {
	const userId = locals.user?.id;
	if (!userId) {
		return {
			recurringItems: [],
			summary: summarizeSubscriptions([]),
			accounts: [],
			categories: []
		};
	}

	const [rawRecurring, accounts, categories] = await Promise.all([
		prisma.recurringTransaction.findMany({
			where: { createdBy: userId, deletedAt: null },
			include: { account: true, category: true },
			orderBy: [{ isActive: 'desc' }, { nextRunDate: 'asc' }]
		}),
		userContextStorage.run({ userId }, () => container.financialService.getAccounts()),
		userContextStorage.run({ userId }, () => container.financialService.getBudgetCategories())
	]);

	const recurringItems: RecurringTransactionEntity[] = rawRecurring.map((item) => ({
		id: item.id,
		accountId: item.accountId,
		toAccountId: item.toAccountId,
		categoryId: item.categoryId,
		type: item.type,
		amount: Number(item.amount),
		description: item.description,
		frequency: item.frequency,
		nextRunDate: item.nextRunDate,
		lastRunDate: item.lastRunDate,
		autoCreate: item.autoCreate,
		isSubscription: item.isSubscription,
		isActive: item.isActive,
		account: {
			id: item.account.id,
			name: item.account.name,
			type: item.account.type,
			balance: Number(item.account.balance),
			createdAt: item.account.createdAt,
			updatedAt: item.account.updatedAt
		},
		category: item.category
			? {
					id: item.category.id,
					name: item.category.name,
					flowType: item.category.flowType,
					categoryType: item.category.categoryType,
					incomeType: item.category.incomeType,
					iconName: item.category.iconName,
					colorHex: item.category.colorHex,
					createdAt: item.category.createdAt,
					updatedAt: item.category.updatedAt
				}
			: undefined,
		createdAt: item.createdAt,
		updatedAt: item.updatedAt
	}));

	return {
		recurringItems,
		summary: summarizeSubscriptions(recurringItems),
		accounts,
		categories
	};
};

export const actions: Actions = {
	create: async ({ locals, request }) => {
		const userId = locals.user?.id;
		if (!userId) return fail(401, { errorMessage: 'Unauthorized' });

		const formData = await request.formData();
		const description = String(formData.get('description') || '').trim();
		const type = String(formData.get('type') || 'EXPENSE') as 'INCOME' | 'EXPENSE';
		const amount = Number(formData.get('amount') || 0);
		const accountId = String(formData.get('accountId') || '');
		const categoryId = String(formData.get('categoryId') || '') || null;
		const frequency = String(formData.get('frequency') || 'MONTHLY') as RecurrenceFrequencyEnum;
		const nextRunDateStr = String(formData.get('nextRunDate') || '');
		const autoCreate = formData.get('autoCreate') === 'on';
		const isSubscription = formData.get('isSubscription') === 'on';

		if (!description || amount <= 0 || !accountId || !nextRunDateStr) {
			return fail(400, { errorMessage: 'Lengkapi deskripsi, nominal, rekening, dan tanggal mulai.' });
		}

		await prisma.recurringTransaction.create({
			data: {
				description,
				type,
				amount,
				accountId,
				categoryId,
				frequency,
				nextRunDate: new Date(`${nextRunDateStr}T02:00:00.000Z`),
				autoCreate,
				isSubscription,
				isActive: true,
				createdBy: userId
			}
		});

		return { successMessage: `Jadwal rutin "${description}" berhasil disimpan.` };
	},

	toggleActive: async ({ locals, request }) => {
		const userId = locals.user?.id;
		if (!userId) return fail(401, { errorMessage: 'Unauthorized' });

		const formData = await request.formData();
		const id = String(formData.get('id') || '');
		const nextActive = formData.get('nextActive') === 'true';

		await prisma.recurringTransaction.updateMany({
			where: { id, createdBy: userId, deletedAt: null },
			data: { isActive: nextActive, updatedBy: userId }
		});

		return { successMessage: nextActive ? 'Jadwal diaktifkan.' : 'Jadwal dijeda.' };
	},

	delete: async ({ locals, request }) => {
		const userId = locals.user?.id;
		if (!userId) return fail(401, { errorMessage: 'Unauthorized' });

		const formData = await request.formData();
		const id = String(formData.get('id') || '');

		await prisma.recurringTransaction.updateMany({
			where: { id, createdBy: userId, deletedAt: null },
			data: { deletedAt: new Date(), deletedBy: userId }
		});

		return { successMessage: 'Jadwal rutin dihapus.' };
	}
};
