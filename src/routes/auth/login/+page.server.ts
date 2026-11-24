import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';
import { validateFormData } from '#lib/utils/validation';
import { loginCredentialSchema } from '#lib/modules/auth/validator';

export const load: PageServerLoad = async ({ cookies }) => {
	const sessionToken = cookies.get('session_token');
	if (sessionToken) {
		const existingSession = await container.authService.validateSession(sessionToken);
		if (existingSession) {
			throw redirect(303, '/dashboard');
		}
	}

	const isProduction = process.env.NODE_ENV === 'production';
	return {
		showQuickLogin: !isProduction
	};
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const formData = await request.formData();
		const validationResult = validateFormData(loginCredentialSchema, formData);

		if (!validationResult.success) {
			return fail(400, {
				errorMessage: validationResult.errorMessage,
				fieldErrors: validationResult.fieldErrors
			});
		}

		const loginResult = await container.authService.login(validationResult.data);

		if (!loginResult.success || !loginResult.sessionToken) {
			// OWASP: Zero-credential echo
			return fail(401, {
				errorMessage: loginResult.errorMessage || 'Username atau password tidak valid.'
			});
		}

		cookies.set('session_token', loginResult.sessionToken, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production',
			maxAge: 60 * 60 * 24 * 7 // 7 days
		});

		throw redirect(303, '/dashboard');
	}
};
