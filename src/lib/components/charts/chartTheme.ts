export interface ChartThemeTokens {
	isDark: boolean;
	textDim: string;
	textPrimary: string;
	gridColor: string;
	surfaceBg: string;
	tooltipBg: string;
	tooltipBorder: string;
	gold: string;
	goldSoft: string;
	green: string;
	greenSoft: string;
	red: string;
	redSoft: string;
	amber: string;
	sky: string;
}

export function getChartThemeTokens(): ChartThemeTokens {
	const isDark =
		typeof document === 'undefined' ? true : document.documentElement.dataset.theme !== 'light';

	if (isDark) {
		return {
			isDark: true,
			textDim: '#8E8B96',
			textPrimary: '#F2F0EA',
			gridColor: 'rgba(255, 255, 255, 0.06)',
			surfaceBg: '#15151A',
			tooltipBg: '#1B1B21',
			tooltipBorder: 'rgba(255, 255, 255, 0.14)',
			gold: '#C9A96A',
			goldSoft: 'rgba(201, 169, 106, 0.22)',
			green: '#6FCF97',
			greenSoft: 'rgba(111, 207, 151, 0.78)',
			red: '#E07A7A',
			redSoft: 'rgba(224, 122, 122, 0.78)',
			amber: '#D9A65C',
			sky: '#38BDF8'
		};
	}

	return {
		isDark: false,
		textDim: '#6E6A76',
		textPrimary: '#1A1A1E',
		gridColor: 'rgba(15, 15, 20, 0.08)',
		surfaceBg: '#FFFFFF',
		tooltipBg: '#FFFFFF',
		tooltipBorder: 'rgba(15, 15, 20, 0.16)',
		gold: '#9A7B3F',
		goldSoft: 'rgba(154, 123, 63, 0.2)',
		green: '#2E9E66',
		greenSoft: 'rgba(46, 158, 102, 0.82)',
		red: '#C75B5B',
		redSoft: 'rgba(199, 91, 91, 0.82)',
		amber: '#B07F2E',
		sky: '#0284C7'
	};
}

export function observeThemeChanges(onThemeChange: () => void): () => void {
	if (typeof document === 'undefined') return () => {};
	const observer = new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.attributeName === 'data-theme') {
				onThemeChange();
				break;
			}
		}
	});
	observer.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ['data-theme']
	});
	return () => observer.disconnect();
}
