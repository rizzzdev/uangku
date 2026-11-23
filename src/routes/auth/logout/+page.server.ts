import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';

export const load: PageServerLoad = async () => {
  throw redirect(303, '/auth/login');
};

export const actions: Actions = {
  default: async ({ cookies }) => {
    const sessionToken = cookies.get('session_token');
    if (sessionToken) {
      await container.authService.logout(sessionToken);
      cookies.delete('session_token', { path: '/' });
    }
    throw redirect(303, '/auth/login');
  }
};
