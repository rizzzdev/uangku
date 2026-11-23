import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { container } from '#lib/container';

export const load: PageServerLoad = async () => {
  const financialAccounts = await container.financialService.getAccounts();
  const totalBalance = financialAccounts.reduce((sum, account) => sum + account.balance, 0);

  return {
    financialAccounts,
    totalBalance
  };
};

export const actions: Actions = {
  createAccount: async ({ request }) => {
    const formData = await request.formData();
    const name = String(formData.get('name') || '').trim();
    const type = String(formData.get('type') || 'REGULAR') as 'CASH' | 'REGULAR' | 'SAVINGS';
    const balance = parseFloat(String(formData.get('balance') || '0'));
    const accountNumber = formData.get('accountNumber') ? String(formData.get('accountNumber')) : null;
    const interestRatePa = formData.get('interestRatePa') ? parseFloat(String(formData.get('interestRatePa'))) : null;

    if (!name || name.length < 2) {
      return fail(400, { errorMessage: 'Nama rekening minimal 2 karakter.' });
    }
    if (balance < 0) {
      return fail(400, { errorMessage: 'Saldo awal tidak boleh negatif.' });
    }

    try {
      await container.financialService.createAccount({
        name,
        type,
        balance,
        accountNumber,
        interestRatePa
      });
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal membuat rekening.';
      return fail(400, { errorMessage: message });
    }
  },

  deleteAccount: async ({ request }) => {
    const formData = await request.formData();
    const accountId = String(formData.get('accountId') || '');

    if (!accountId) {
      return fail(400, { errorMessage: 'ID rekening tidak valid.' });
    }

    try {
      await container.financialService.deleteAccount(accountId);
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghapus rekening.';
      return fail(400, { errorMessage: message });
    }
  }
};
