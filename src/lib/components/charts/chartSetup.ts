import {
	ArcElement,
	BarController,
	BarElement,
	CategoryScale,
	Chart,
	DoughnutController,
	Filler,
	Legend,
	LinearScale,
	LineController,
	LineElement,
	PointElement,
	Tooltip
} from 'chart.js';

let isChartRegistered = false;

export function ensureChartJsRegistered(): typeof Chart {
	if (!isChartRegistered) {
		Chart.register(
			BarController,
			BarElement,
			LineController,
			LineElement,
			PointElement,
			DoughnutController,
			ArcElement,
			CategoryScale,
			LinearScale,
			Tooltip,
			Legend,
			Filler
		);
		isChartRegistered = true;
	}
	return Chart;
}

export function formatRupiahFull(amount: number): string {
	return new Intl.NumberFormat('id-ID', {
		style: 'currency',
		currency: 'IDR',
		minimumFractionDigits: 0,
		maximumFractionDigits: 0
	}).format(amount);
}

export function formatRupiahCompact(amount: number): string {
	const absVal = Math.abs(amount);
	const sign = amount < 0 ? '-' : '';
	if (absVal >= 1_000_000_000) {
		return `${sign}Rp ${(absVal / 1_000_000_000).toFixed(1).replace('.0', '')}M`;
	}
	if (absVal >= 1_000_000) {
		return `${sign}Rp ${(absVal / 1_000_000).toFixed(1).replace('.0', '')}jt`;
	}
	if (absVal >= 1_000) {
		return `${sign}Rp ${Math.round(absVal / 1_000)}rb`;
	}
	return `${sign}Rp ${absVal}`;
}
