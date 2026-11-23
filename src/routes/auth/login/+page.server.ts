import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';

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
    const username = String(formData.get('username') || '').trim();
    const password = String(formData.get('password') || '');

    // Server-side instant validation
    if (!username || !password) {
      return fail(400, {
        errorMessage: 'Username dan password wajib diisi.'
      });
    }

    const loginResult = await container.authService.login({ username, password });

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
