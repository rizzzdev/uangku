<script lang="ts">
	import type { Chart as ChartInstance, ChartConfiguration } from 'chart.js';
	import type { AnalyticsMonthlyTrendPoint } from '#lib/modules/financial/types';
	import { ensureChartJsRegistered, formatRupiahCompact, formatRupiahFull } from './chartSetup';
	import { getChartThemeTokens, observeThemeChanges } from './chartTheme';

	interface CashflowTrendChartProps {
		trendData: AnalyticsMonthlyTrendPoint[];
		selectedPeriodKey: string;
		includeDebtAndReceivable?: boolean;
		onselectperiod?: (periodKey: string) => void;
	}

	const {
		trendData,
		selectedPeriodKey,
		includeDebtAndReceivable = false,
		onselectperiod
	}: CashflowTrendChartProps = $props();

	let canvasElement = $state<HTMLCanvasElement | null>(null);
	let themeVersion = $state(0);

	$effect(() => {
		return observeThemeChanges(() => {
			themeVersion += 1;
		});
	});

	$effect(() => {
		// Track reactive dependencies
		void themeVersion;
		const items = trendData;
		const activeKey = selectedPeriodKey;
		const withFinancing = includeDebtAndReceivable;

		if (typeof window === 'undefined' || !canvasElement) return;

		const ChartCtor = ensureChartJsRegistered();
		const tokens = getChartThemeTokens();

		const labels = items.map((pt) => pt.label);
		const inflowSeries = items.map((pt) =>
			withFinancing ? pt.income + pt.receivablePayment : pt.income
		);
		const outflowSeries = items.map((pt) =>
			withFinancing ? pt.expense + pt.debtPayment + pt.receivableDisbursement : pt.expense
		);
		const netSeries = items.map((pt) => (withFinancing ? pt.netCashflow : pt.operatingSurplus));

		const incomeBgColors = items.map((pt) =>
			pt.periodKey === activeKey ? tokens.green : tokens.greenSoft
		);
		const expenseBgColors = items.map((pt) =>
			pt.periodKey === activeKey ? tokens.red : tokens.redSoft
		);

		const config: ChartConfiguration = {
			type: 'bar',
			data: {
				labels,
				datasets: [
					{
						type: 'line',
						label: withFinancing ? 'Net Cashflow Total' : 'Surplus Operasional',
						data: netSeries,
						borderColor: tokens.gold,
						backgroundColor: tokens.goldSoft,
						borderWidth: 2,
						pointRadius: items.map((pt) => (pt.periodKey === activeKey ? 5 : 3)),
						pointBackgroundColor: tokens.gold,
						tension: 0.3,
						order: 0
					},
					{
						type: 'bar',
						label: withFinancing ? 'Total Kas Masuk' : 'Pemasukan',
						data: inflowSeries,
						backgroundColor: incomeBgColors,
						borderRadius: 6,
						maxBarThickness: 28,
						order: 1
					},
					{
						type: 'bar',
						label: withFinancing ? 'Total Kas Keluar' : 'Pengeluaran',
						data: outflowSeries,
						backgroundColor: expenseBgColors,
						borderRadius: 6,
						maxBarThickness: 28,
						order: 2
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				interaction: {
					mode: 'index',
					intersect: false
				},
				onClick: (_event, elements) => {
					if (elements.length > 0 && onselectperiod) {
						const idx = elements[0].index;
						const clickedPeriod = items[idx]?.periodKey;
						if (clickedPeriod) {
							onselectperiod(clickedPeriod);
						}
					}
				},
				plugins: {
					legend: {
						position: 'top',
						align: 'end',
						labels: {
							color: tokens.textDim,
							boxWidth: 10,
							boxHeight: 10,
							usePointStyle: true,
							font: { size: 11, family: 'Inter, system-ui, sans-serif' }
						}
					},
					tooltip: {
						backgroundColor: tokens.tooltipBg,
						titleColor: tokens.textPrimary,
						bodyColor: tokens.textPrimary,
						borderColor: tokens.tooltipBorder,
						borderWidth: 1,
						padding: 10,
						callbacks: {
							label: (ctx) => `${ctx.dataset.label}: ${formatRupiahFull(Number(ctx.parsed.y ?? 0))}`
						}
					}
				},
				scales: {
					x: {
						grid: { display: false },
						ticks: {
							color: (ctx) =>
								items[ctx.index]?.periodKey === activeKey ? tokens.gold : tokens.textDim,
							font: { size: 11, weight: 'bold' }
						}
					},
					y: {
						grid: { color: tokens.gridColor },
						border: { display: false },
						ticks: {
							color: tokens.textDim,
							font: { size: 10 },
							callback: (val) => formatRupiahCompact(Number(val))
						}
					}
				}
			}
		};

		const instance: ChartInstance = new ChartCtor(canvasElement, config);
		return () => {
			instance.destroy();
		};
	});
</script>

<div class="chart-sensitive relative h-64 w-full sm:h-72">
	<canvas bind:this={canvasElement} class="h-full w-full cursor-pointer"></canvas>
</div>
