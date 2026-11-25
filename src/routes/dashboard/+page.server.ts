import type { PageServerLoad } from './$types';
import { container } from '#lib/container';
import { getCurrentPeriodKey } from '#lib/utils/date';

export const load: PageServerLoad = async ({ url }) => {
	const currentPeriodKey = url.searchParams.get('period') || getCurrentPeriodKey();
	const dashboardMetrics = await container.financialService.getDashboardMetrics(currentPeriodKey);
	const financialAccounts = await container.financialService.getAccounts();

	return {
		dashboardMetrics,
		financialAccounts,
		currentPeriodKey
	};
};
