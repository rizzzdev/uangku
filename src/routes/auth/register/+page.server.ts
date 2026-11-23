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
  return {};
};

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    const formData = await request.formData();
    const fullName = String(formData.get('fullName') || '').trim();
    const username = String(formData.get('username') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');
    const confirmPassword = String(formData.get('confirmPassword') || '');

    if (!fullName || !username || !email || !password || !confirmPassword) {
      return fail(400, {
        errorMessage: 'Semua kolom pendaftaran wajib diisi.'
      });
    }

    if (password !== confirmPassword) {
      return fail(400, {
        errorMessage: 'Konfirmasi password tidak cocok dengan password.'
      });
    }

    const registrationResult = await container.authService.register({
      fullName,
      username,
      email,
      password,
      confirmPassword
    });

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
