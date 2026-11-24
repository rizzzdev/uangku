import type { PageServerLoad } from './$types';
import { container } from '#lib/container';

export const load: PageServerLoad = async ({ url }) => {
	const currentDate = new Date();
	const defaultPeriodKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
	const currentPeriodKey = url.searchParams.get('period') || defaultPeriodKey;
	const dashboardMetrics = await container.financialService.getDashboardMetrics(currentPeriodKey);
	const financialAccounts = await container.financialService.getAccounts();

	return {
		dashboardMetrics,
		financialAccounts,
		currentPeriodKey
	};
};
