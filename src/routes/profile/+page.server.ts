import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { prisma } from '#lib/db';
import { container } from '#lib/container';
import { userContextStorage } from '#lib/server/context';
import { validateFormData } from '#lib/utils/validation';
import { updateProfileSchema, changePasswordSchema } from '#lib/modules/auth/validator';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(303, '/auth/login');
	}

	const userId = locals.user.id;
	const [profileUser, userMeta, categories, rules] = await Promise.all([
		container.authService.getUserProfile(userId),
		prisma.user.findUnique({ where: { id: userId }, select: { budgetCycleStartDay: true } }),
		userContextStorage.run({ userId }, () => container.financialService.getBudgetCategories()),
		prisma.categorizationRule.findMany({
			where: { createdBy: userId, deletedAt: null },
			include: { category: true },
			orderBy: { priority: 'desc' }
		})
	]);

	return {
		profileUser: profileUser || locals.user,
		budgetCycleStartDay: userMeta?.budgetCycleStartDay ?? 1,
		categories,
		rules: rules.map((r) => ({
			id: r.id,
			keyword: r.keyword,
			categoryId: r.categoryId,
			categoryName: r.category.name,
			priority: r.priority
		}))
	};
};

export const actions: Actions = {
	updateProfile: async ({ request, locals }) => {
		if (!locals.user) {
			return fail(401, { errorMessage: 'Sesi login telah berakhir. Silakan login kembali.' });
		}

		const formData = await request.formData();
		const validationResult = validateFormData(updateProfileSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			const updatedUser = await container.authService.updateProfile(locals.user.id, {
				fullName: validationResult.data.fullName,
				username: validationResult.data.username
			});

			return {
				success: true,
				actionType: 'updateProfile',
				user: updatedUser
			};
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal memperbarui profil pengguna.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	changePassword: async ({ request, locals }) => {
		if (!locals.user) {
			return fail(401, { errorMessage: 'Sesi login telah berakhir. Silakan login kembali.' });
		}

		const formData = await request.formData();
		const validationResult = validateFormData(changePasswordSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		try {
			await container.authService.changePassword(locals.user.id, {
				currentPassword: validationResult.data.currentPassword,
				newPassword: validationResult.data.newPassword,
				confirmPassword: validationResult.data.confirmPassword
			});

			return {
				success: true,
				actionType: 'changePassword'
			};
		} catch (caughtError) {
			const displayMessage =
				caughtError instanceof Error ? caughtError.message : 'Gagal mengubah kata sandi.';
			return fail(400, { errorMessage: displayMessage });
		}
	},

	updateCycleDay: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { errorMessage: 'Unauthorized' });
		const formData = await request.formData();
		const day = Math.max(1, Math.min(28, Number(formData.get('budgetCycleStartDay') || 1)));

		await prisma.user.update({
			where: { id: locals.user.id },
			data: { budgetCycleStartDay: day }
		});
		return { success: true, actionType: 'updateCycleDay' };
	},

	createRule: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { errorMessage: 'Unauthorized' });
		const formData = await request.formData();
		const keyword = String(formData.get('keyword') || '').trim();
		const categoryId = String(formData.get('categoryId') || '');
		const priority = Number(formData.get('priority') || 0);

		if (!keyword || !categoryId) {
			return fail(400, { errorMessage: 'Kata kunci dan kategori wajib diisi.' });
		}

		await prisma.categorizationRule.create({
			data: {
				keyword,
				categoryId,
				priority,
				createdBy: locals.user.id
			}
		});
		return { success: true, actionType: 'createRule' };
	},

	deleteRule: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { errorMessage: 'Unauthorized' });
		const formData = await request.formData();
		const ruleId = String(formData.get('ruleId') || '');

		await prisma.categorizationRule.updateMany({
			where: { id: ruleId, createdBy: locals.user.id, deletedAt: null },
			data: { deletedAt: new Date() }
		});
		return { success: true, actionType: 'deleteRule' };
	}
};
