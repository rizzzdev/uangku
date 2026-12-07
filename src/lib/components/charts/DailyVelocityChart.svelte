<script lang="ts">
	import type { Chart as ChartInstance, ChartConfiguration } from 'chart.js';
	import type { AnalyticsDailyPoint } from '#lib/modules/financial/types';
	import { ensureChartJsRegistered, formatRupiahCompact, formatRupiahFull } from './chartSetup';
	import { getChartThemeTokens, observeThemeChanges } from './chartTheme';

	interface DailyVelocityChartProps {
		dailySeries: AnalyticsDailyPoint[];
		mode?: 'daily' | 'cumulative';
		totalBudgetAllocated?: number;
		comparisonLabel?: string;
	}

	const {
		dailySeries,
		mode = 'daily',
		totalBudgetAllocated = 0,
		comparisonLabel = 'Bulan Lalu'
	}: DailyVelocityChartProps = $props();

	let canvasElement = $state<HTMLCanvasElement | null>(null);
	let themeVersion = $state(0);

	$effect(() => {
		return observeThemeChanges(() => {
			themeVersion += 1;
		});
	});

	$effect(() => {
		void themeVersion;
		const points = dailySeries;
		const activeMode = mode;
		const budgetLimit = totalBudgetAllocated;
		const prevLabel = comparisonLabel;

		if (typeof window === 'undefined' || !canvasElement) return;

		const ChartCtor = ensureChartJsRegistered();
		const tokens = getChartThemeTokens();
		const labels = points.map((p) => String(p.day));

		let config: ChartConfiguration;

		if (activeMode === 'daily') {
			config = {
				type: 'bar',
				data: {
					labels,
					datasets: [
						{
							label: 'Pemasukan',
							data: points.map((p) => p.income),
							backgroundColor: tokens.greenSoft,
							borderRadius: 4,
							maxBarThickness: 12
						},
						{
							label: 'Pengeluaran',
							data: points.map((p) => p.expense),
							backgroundColor: tokens.redSoft,
							borderRadius: 4,
							maxBarThickness: 12
						},
						{
							label: 'Utang & Piutang',
							data: points.map(
								(p) => p.debtPayment + p.receivableDisbursement + p.receivablePayment
							),
							backgroundColor: tokens.amber,
							borderRadius: 4,
							maxBarThickness: 12
						}
					]
				},
				options: {
					responsive: true,
					maintainAspectRatio: false,
					interaction: { mode: 'index', intersect: false },
					plugins: {
						legend: {
							position: 'top',
							align: 'end',
							labels: {
								color: tokens.textDim,
								boxWidth: 10,
								boxHeight: 10,
								usePointStyle: true,
								font: { size: 11 }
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
								title: (items) => `Tanggal ${items[0]?.label || ''}`,
								label: (ctx) =>
									`${ctx.dataset.label}: ${formatRupiahFull(Number(ctx.parsed.y ?? 0))}`
							}
						}
					},
					scales: {
						x: {
							grid: { display: false },
							ticks: { color: tokens.textDim, font: { size: 10 }, maxRotation: 0 }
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
		} else {
			const datasets: ChartConfiguration['data']['datasets'] = [
				{
					label: 'Kumulatif Pengeluaran',
					data: points.map((p) => p.cumulativeExpense),
					borderColor: tokens.red,
					backgroundColor: tokens.isDark ? 'rgba(224, 122, 122, 0.14)' : 'rgba(199, 91, 91, 0.12)',
					borderWidth: 2,
					fill: true,
					tension: 0.25,
					pointRadius: 0,
					pointHoverRadius: 4
				},
				{
					label: prevLabel,
					data: points.map((p) => p.comparisonCumulativeExpense),
					borderColor: tokens.textDim,
					borderDash: [5, 4],
					borderWidth: 1.5,
					fill: false,
					tension: 0.25,
					pointRadius: 0,
					pointHoverRadius: 4
				}
			];

			if (budgetLimit > 0) {
				datasets.push({
					label: 'Total Alokasi Budget',
					data: points.map(() => budgetLimit),
					borderColor: tokens.gold,
					borderDash: [3, 3],
					borderWidth: 1.5,
					fill: false,
					pointRadius: 0
				});
			}

			config = {
				type: 'line',
				data: { labels, datasets },
				options: {
					responsive: true,
					maintainAspectRatio: false,
					interaction: { mode: 'index', intersect: false },
					plugins: {
						legend: {
							position: 'top',
							align: 'end',
							labels: {
								color: tokens.textDim,
								boxWidth: 10,
								boxHeight: 10,
								usePointStyle: true,
								font: { size: 11 }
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
								title: (items) => `Kumulatif s.d. Tgl ${items[0]?.label || ''}`,
								label: (ctx) =>
									`${ctx.dataset.label}: ${formatRupiahFull(Number(ctx.parsed.y ?? 0))}`
							}
						}
					},
					scales: {
						x: {
							grid: { display: false },
							ticks: { color: tokens.textDim, font: { size: 10 }, maxRotation: 0 }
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
		}

		const instance: ChartInstance = new ChartCtor(canvasElement, config);
		return () => {
			instance.destroy();
		};
	});
</script>

<div class="chart-sensitive relative h-64 w-full sm:h-72">
	<canvas bind:this={canvasElement} class="h-full w-full"></canvas>
</div>
