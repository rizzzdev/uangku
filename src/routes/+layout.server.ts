import type { LayoutServerLoad } from './$types';
import { container } from '#lib/container';

export const load: LayoutServerLoad = async ({ cookies, url }) => {
  const sessionToken = cookies.get('session_token');
  let currentSession = null;

  if (sessionToken) {
    currentSession = await container.authService.validateSession(sessionToken);
  }

  // If user is not authenticated and not on login page, let's provide default seed user for prototype exploration
  if (!currentSession && !url.pathname.startsWith('/auth/login')) {
    const defaultSeedUser = await container.authService.getDefaultSeedUser();
    currentSession = {
      sessionId: 'session-demo-prototype',
      userId: defaultSeedUser.id,
      tokenHash: 'prototype-default-token',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      user: defaultSeedUser
    };
  }

  const financialAccounts = await container.financialService.getAccounts();
  const budgetCategories = await container.financialService.getBudgetCategories();
  const debtRecords = await container.financialService.getDebtRecords();

  return {
    currentUserSession: currentSession,
    accountOptions: financialAccounts.map((account) => ({
      value: account.id,
      label: `${account.name} (Rp ${account.balance.toLocaleString('id-ID')})`
    })),
    categoryOptions: budgetCategories.map((category) => ({
      value: category.id,
      label: category.name,
      flowType: category.flowType
    })),
    debtOptions: debtRecords
      .filter((d) => d.status !== 'PAID')
      .map((debt) => ({
        value: debt.id,
        label: `${debt.creditorName} (Sisa: Rp ${debt.remainingAmount.toLocaleString('id-ID')})`
      }))
  };
};
