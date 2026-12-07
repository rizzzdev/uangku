import type { PageServerLoad } from './$types';
import { container } from '#lib/container';
import { getCurrentPeriodKey, isValidPeriodKey } from '#lib/utils/date';
import type { AnalyticsComparisonMode } from '#lib/modules/financial/types';

export const load: PageServerLoad = async ({ url }) => {
	const rawPeriod = url.searchParams.get('period') || '';
	const periodKey = isValidPeriodKey(rawPeriod) ? rawPeriod : getCurrentPeriodKey();
	const accountId = url.searchParams.get('accountId') || 'ALL';
	const rawCompare = url.searchParams.get('compare');
	const compareMode: AnalyticsComparisonMode = rawCompare === 'AVG_3M' ? 'AVG_3M' : 'MOM';
	const rawTrend = url.searchParams.get('trend');
	const trendMonths: 6 | 12 = rawTrend === '12' ? 12 : 6;

	const [analytics, accounts] = await Promise.all([
		container.financialService.getMonthlyAnalytics({
			periodKey,
			accountId,
			compareMode,
			trendMonths
		}),
		container.financialService.getAccounts()
	]);

	return {
		analytics,
		accounts,
		filters: {
			periodKey,
			accountId,
			compareMode,
			trendMonths
		}
	};
};
