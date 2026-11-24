import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';
import { validateFormData } from '#lib/utils/validation';
import { registerUserSchema } from '#lib/modules/auth/validator';

export const load: PageServerLoad = async ({ cookies }) => {
	const sessionToken = cookies.get('session_token');
	if (sessionToken) {
		const existingSession = await container.authService.validateSession(sessionToken);
		if (existingSession) {
			throw redirect(303, '/dashboard');
		}
	}
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(registerUserSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		const registrationResult = await container.authService.register(validationResult.data);

		if (!registrationResult.success || !registrationResult.sessionToken) {
			return fail(400, {
				errorMessage: registrationResult.errorMessage || 'Pendaftaran gagal diproses.'
			});
		}

		cookies.set('session_token', registrationResult.sessionToken, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production',
			maxAge: 60 * 60 * 24 * 7 // 7 days
		});

		throw redirect(303, '/dashboard');
	}
};
