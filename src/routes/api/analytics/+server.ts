import { json, type RequestHandler } from '@sveltejs/kit';
import { container } from '#lib/container';
import { getCurrentPeriodKey, isValidPeriodKey } from '#lib/utils/date';
import type { AnalyticsComparisonMode } from '#lib/modules/financial/types';

export const GET: RequestHandler = async ({ url }) => {
	const rawPeriod = url.searchParams.get('period') || '';
	const periodKey = isValidPeriodKey(rawPeriod) ? rawPeriod : getCurrentPeriodKey();
	const accountId = url.searchParams.get('accountId') || 'ALL';
	const compareMode: AnalyticsComparisonMode =
		url.searchParams.get('compare') === 'AVG_3M' ? 'AVG_3M' : 'MOM';
	const trendMonths: 6 | 12 = url.searchParams.get('trend') === '12' ? 12 : 6;

	try {
		const analytics = await container.financialService.getMonthlyAnalytics({
			periodKey,
			accountId,
			compareMode,
			trendMonths
		});

		return json(
			{
				success: true,
				data: analytics,
				timestamp: new Date().toISOString()
			},
			{
				headers: {
					'Cache-Control': 'private, no-cache'
				}
			}
		);
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Gagal memuat data analitik.';
		return json(
			{
				success: false,
				errorMessage: message
			},
			{ status: 400 }
		);
	}
};
