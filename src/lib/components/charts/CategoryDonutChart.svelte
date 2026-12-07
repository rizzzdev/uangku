<script lang="ts">
	import type { Chart as ChartInstance, ChartConfiguration } from 'chart.js';
	import type { AnalyticsCategoryBreakdownItem } from '#lib/modules/financial/types';
	import { ensureChartJsRegistered, formatRupiahFull } from './chartSetup';
	import { getChartThemeTokens, observeThemeChanges } from './chartTheme';

	interface CategoryDonutChartProps {
		categories: AnalyticsCategoryBreakdownItem[];
		totalAmount: number;
		centerLabel?: string;
		highlightedIndex?: number | null;
	}

	const {
		categories,
		totalAmount,
		centerLabel = 'Total',
		highlightedIndex = null
	}: CategoryDonutChartProps = $props();

	let canvasElement = $state<HTMLCanvasElement | null>(null);
	let chartInstance = $state<ChartInstance<'doughnut', number[], string> | null>(null);
	let themeVersion = $state(0);

	$effect(() => {
		return observeThemeChanges(() => {
			themeVersion += 1;
		});
	});

	// Top 5 + "Lainnya" rule
	const chartSlices = $derived.by(() => {
		if (categories.length <= 5) {
			return categories.map((c) => ({
				name: c.name,
				amount: c.amount,
				colorHex: c.colorHex || '#C9A96A'
			}));
		}
		const top5 = categories.slice(0, 5).map((c) => ({
			name: c.name,
			amount: c.amount,
			colorHex: c.colorHex || '#C9A96A'
		}));
		const othersSum = categories.slice(5).reduce((sum, c) => sum + c.amount, 0);
		return [
			...top5,
			{
				name: `Lainnya (${categories.length - 5} kategori)`,
				amount: othersSum,
				colorHex: '#5E5B66'
			}
		];
	});

	$effect(() => {
		void themeVersion;
		const slices = chartSlices;
		const total = totalAmount;

		if (typeof window === 'undefined' || !canvasElement) return;

		const ChartCtor = ensureChartJsRegistered();
		const tokens = getChartThemeTokens();

		const config: ChartConfiguration<'doughnut', number[], string> = {
			type: 'doughnut',
			data: {
				labels: slices.map((s) => s.name),
				datasets: [
					{
						data: slices.map((s) => s.amount),
						backgroundColor: slices.map((s) => s.colorHex),
						borderColor: tokens.surfaceBg,
						borderWidth: 2,
						hoverOffset: 6
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				cutout: '68%',
				plugins: {
					legend: { display: false },
					tooltip: {
						backgroundColor: tokens.tooltipBg,
						titleColor: tokens.textPrimary,
						bodyColor: tokens.textPrimary,
						borderColor: tokens.tooltipBorder,
						borderWidth: 1,
						padding: 10,
						callbacks: {
							label: (ctx) => {
								const val = Number(ctx.parsed || 0);
								const pct = total > 0 ? Math.round((val / total) * 1000) / 10 : 0;
								return `${formatRupiahFull(val)} (${pct}%)`;
							}
						}
					}
				}
			}
		};

		const instance = new ChartCtor<'doughnut', number[], string>(canvasElement, config);
		chartInstance = instance;

		return () => {
			chartInstance = null;
			instance.destroy();
		};
	});

	$effect(() => {
		if (!chartInstance) return;
		const targetIdx =
			highlightedIndex === null
				? -1
				: highlightedIndex < 5 || chartSlices.length <= 5
					? highlightedIndex
					: 5;

		if (targetIdx >= 0 && targetIdx < chartSlices.length) {
			chartInstance.setActiveElements([{ datasetIndex: 0, index: targetIdx }]);
		} else {
			chartInstance.setActiveElements([]);
		}
		chartInstance.update('none');
	});
</script>

<div class="relative mx-auto flex h-52 w-52 items-center justify-center">
	<div class="chart-sensitive h-full w-full">
		<canvas bind:this={canvasElement} class="h-full w-full"></canvas>
	</div>
	<div
		class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
	>
		<span class="text-[10px] font-semibold tracking-wider text-[#8E8B96] uppercase">
			{centerLabel}
		</span>
		<span class="money mt-0.5 font-display text-sm font-semibold text-[#F2F0EA]">
			{formatRupiahFull(totalAmount)}
		</span>
	</div>
</div>
