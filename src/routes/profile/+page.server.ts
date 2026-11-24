import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';
import { validateFormData } from '#lib/utils/validation';
import { updateProfileSchema, changePasswordSchema } from '#lib/modules/auth/validator';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(303, '/auth/login');
	}

	const profileUser =
		(await container.authService.getUserProfile(locals.user.id)) || locals.user;

	return {
		profileUser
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
	}
};
