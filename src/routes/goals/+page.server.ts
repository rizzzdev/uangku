import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { prisma } from '#lib/db';
import { container } from '#lib/container';
import { userContextStorage } from '#lib/server/context';
import { computeGoalProjection } from '#lib/modules/financial/goals-helper';

export const load: PageServerLoad = async ({ locals }) => {
	const userId = locals.user?.id;
	if (!userId) {
		return { goals: [], savingsAccounts: [] };
	}

	const [rawGoals, accounts] = await Promise.all([
		prisma.savingsGoal.findMany({
			where: { createdBy: userId, deletedAt: null },
			include: { account: true },
			orderBy: [{ isCompleted: 'asc' }, { createdAt: 'desc' }]
		}),
		userContextStorage.run({ userId }, () => container.financialService.getAccounts())
	]);

	const savingsAccounts = accounts.filter(
		(acc) => acc.type === 'SAVINGS' || acc.type === 'INVESTMENT' || acc.type === 'REGULAR'
	);

	const goals = rawGoals.map((goal) => {
		const targetAmount = Number(goal.targetAmount);
		const currentAmount = Number(goal.currentAmount);
		const projection = computeGoalProjection({
			targetAmount,
			currentAmount,
			targetDate: goal.targetDate
		});
		return {
			id: goal.id,
			accountId: goal.accountId,
			accountName: goal.account.name,
			name: goal.name,
			targetAmount,
			currentAmount,
			targetDate: goal.targetDate ? goal.targetDate.toISOString().slice(0, 10) : null,
			iconName: goal.iconName,
			colorHex: goal.colorHex,
			isEmergency: goal.isEmergency,
			isCompleted: goal.isCompleted,
			projection
		};
	});

	return { goals, savingsAccounts };
};

export const actions: Actions = {
	create: async ({ locals, request }) => {
		const userId = locals.user?.id;
		if (!userId) return fail(401, { errorMessage: 'Unauthorized' });

		const formData = await request.formData();
		const name = String(formData.get('name') || '').trim();
		const accountId = String(formData.get('accountId') || '').trim();
		const targetAmount = Number(formData.get('targetAmount') || 0);
		const currentAmount = Number(formData.get('currentAmount') || 0);
		const targetDateStr = String(formData.get('targetDate') || '').trim();
		const isEmergency = formData.get('isEmergency') === 'on';

		if (name.length < 2 || !accountId || targetAmount <= 0) {
			return fail(400, { errorMessage: 'Nama target, rekening, dan nominal target wajib valid.' });
		}

		await prisma.savingsGoal.create({
			data: {
				name,
				accountId,
				targetAmount,
				currentAmount: Math.max(0, currentAmount),
				targetDate: targetDateStr ? new Date(`${targetDateStr}T00:00:00.000Z`) : null,
				isEmergency,
				isCompleted: currentAmount >= targetAmount,
				createdBy: userId
			}
		});

		return { successMessage: `Target "${name}" berhasil ditambahkan.` };
	},

	contribute: async ({ locals, request }) => {
		const userId = locals.user?.id;
		if (!userId) return fail(401, { errorMessage: 'Unauthorized' });

		const formData = await request.formData();
		const goalId = String(formData.get('goalId') || '');
		const deltaAmount = Number(formData.get('amount') || 0);

		const goal = await prisma.savingsGoal.findFirst({
			where: { id: goalId, createdBy: userId, deletedAt: null }
		});
		if (!goal || deltaAmount === 0) {
			return fail(400, { errorMessage: 'Target tidak ditemukan atau nominal tidak valid.' });
		}

		const nextCurrent = Math.max(0, Number(goal.currentAmount) + deltaAmount);
		const targetAmount = Number(goal.targetAmount);

		await prisma.savingsGoal.update({
			where: { id: goal.id },
			data: {
				currentAmount: nextCurrent,
				isCompleted: nextCurrent >= targetAmount,
				updatedBy: userId
			}
		});

		return { successMessage: `Saldo target "${goal.name}" diperbarui.` };
	},

	delete: async ({ locals, request }) => {
		const userId = locals.user?.id;
		if (!userId) return fail(401, { errorMessage: 'Unauthorized' });

		const formData = await request.formData();
		const goalId = String(formData.get('goalId') || '');

		await prisma.savingsGoal.updateMany({
			where: { id: goalId, createdBy: userId, deletedAt: null },
			data: { deletedAt: new Date(), deletedBy: userId }
		});

		return { successMessage: 'Target berhasil dihapus.' };
	}
};
