import type { PageServerLoad } from './$types';
import { container } from '#lib/container';

export const load: PageServerLoad = async ({ url }) => {
  const currentPeriodKey = url.searchParams.get('period') || '2026-11';
  const dashboardMetrics = await container.financialService.getDashboardMetrics(currentPeriodKey);
  const financialAccounts = await container.financialService.getAccounts();

  return {
    dashboardMetrics,
    financialAccounts,
    currentPeriodKey
  };
};
