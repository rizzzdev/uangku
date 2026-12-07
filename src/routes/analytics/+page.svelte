<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import {
		Card,
		Icon,
		Input,
		MetricCard,
		Select,
		type SelectOptionItem
	} from '#lib/components/atoms';
	import { EmptyStateAlert } from '#lib/components/molecules';
	import {
		CashflowTrendChart,
		CategoryDonutChart,
		DailyVelocityChart
	} from '#lib/components/charts';
	import { formatRupiahFull } from '#lib/components/charts/chartSetup';
	import {
		AnalyticsAccountBudgetPanel,
		AnalyticsTransactionTypesGrid
	} from '#lib/components/organisms';
	import {
		formatPeriodLabelIndonesian,
		getCurrentPeriodKey,
		getPreviousPeriodKey,
		shiftPeriodKey
	} from '#lib/utils/date';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let selectedPeriod = $state('');
	let selectedAccountId = $state('ALL');
	let selectedCompareMode = $state<'MOM' | 'AVG_3M'>('MOM');
	let selectedTrendMonths = $state<6 | 12>(6);

	// Local UI toggles (no server reload needed)
	let trendIncludeFinancing = $state(false);
	let dailyChartMode = $state<'daily' | 'cumulative'>('daily');
	let activeCategoryTab = $state<'EXPENSE' | 'INCOME'>('EXPENSE');
	let highlightedCategoryIdx = $state<number | null>(null);

	$effect.pre(() => {
		selectedPeriod = data.filters.periodKey;
		selectedAccountId = data.filters.accountId;
		selectedCompareMode = data.filters.compareMode;
		selectedTrendMonths = data.filters.trendMonths;
	});

	const analytics = $derived(data.analytics);
	const periodInfo = $derived(analytics.periodInfo);
	const kpis = $derived(analytics.kpis);

	const thisMonthKey = getCurrentPeriodKey();
	const lastMonthKey = getPreviousPeriodKey(thisMonthKey);

	function navigateWithFilters(
		overrides: {
			period?: string;
			accountId?: string;
			compare?: 'MOM' | 'AVG_3M';
			trend?: 6 | 12;
		} = {}
	): void {
		const p = overrides.period ?? selectedPeriod;
		const a = overrides.accountId ?? selectedAccountId;
		const c = overrides.compare ?? selectedCompareMode;
		const t = overrides.trend ?? selectedTrendMonths;
		const params = new SvelteURLSearchParams();
		if (p) params.set('period', p);
		if (a && a !== 'ALL') params.set('accountId', a);
		if (c !== 'MOM') params.set('compare', c);
		if (t !== 6) params.set('trend', String(t));
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${resolve('/analytics')}?${params.toString()}`);
	}

	const accountFilterOptions = $derived<SelectOptionItem[]>([
		{ value: 'ALL', label: 'Semua Rekening (Konsolidasi)' },
		...data.accounts.map((acc) => ({ value: acc.id, label: acc.name }))
	]);

	function formatDeltaLabel(
		deltaAmount: number,
		deltaPercent: number | null,
		suffix: string
	): string {
		const sign = deltaAmount > 0 ? '+' : deltaAmount < 0 ? '−' : '';
		const absAmount = formatRupiahFull(Math.abs(deltaAmount));
		const pctPart =
			deltaPercent !== null ? ` (${deltaPercent > 0 ? '+' : ''}${deltaPercent}%)` : '';
		return `${sign}${absAmount}${pctPart} ${suffix}`;
	}

	function resolveDeltaType(
		deltaAmount: number,
		invertForExpense: boolean = false
	): 'positive' | 'negative' | 'neutral' {
		if (deltaAmount === 0) return 'neutral';
		if (invertForExpense) {
			return deltaAmount < 0 ? 'positive' : 'negative';
		}
		return deltaAmount > 0 ? 'positive' : 'negative';
	}

	const activeCategories = $derived(
		activeCategoryTab === 'EXPENSE' ? analytics.expenseCategories : analytics.incomeCategories
	);
	const activeCategoryTotal = $derived(
		activeCategoryTab === 'EXPENSE' ? kpis.expense.current : kpis.income.current
	);

	// Behavioral ratios
	const expenseTotalForStructure = $derived(
		analytics.expenseStructure.mandatoryAmount +
			analytics.expenseStructure.optionalAmount +
			analytics.expenseStructure.uncategorizedAmount
	);
	const mandatoryPct = $derived(
		expenseTotalForStructure > 0
			? Math.round((analytics.expenseStructure.mandatoryAmount / expenseTotalForStructure) * 100)
			: 0
	);
	const optionalPct = $derived(
		expenseTotalForStructure > 0
			? Math.round((analytics.expenseStructure.optionalAmount / expenseTotalForStructure) * 100)
			: 0
	);

	const incomeTotalForStructure = $derived(
		analytics.incomeStructure.fixedAmount +
			analytics.incomeStructure.variableAmount +
			analytics.incomeStructure.uncategorizedAmount
	);
	const fixedIncomePct = $derived(
		incomeTotalForStructure > 0
			? Math.round((analytics.incomeStructure.fixedAmount / incomeTotalForStructure) * 100)
			: 0
	);
	const variableIncomePct = $derived(
		incomeTotalForStructure > 0
			? Math.round((analytics.incomeStructure.variableAmount / incomeTotalForStructure) * 100)
			: 0
	);
</script>

<div class="space-y-6">
	<!-- 1. Header & Smart Period Controls -->
	<div class="flex flex-col gap-4 border-b border-white/[0.07] pb-4">
		<div>
			<div class="flex flex-wrap items-center gap-2">
				<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
					Analitik Transaksi
				</h1>
				<span
					class="rounded-full border border-[#C9A96A]/30 bg-[#C9A96A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#DFC18A]"
				>
					{periodInfo.periodLabel}
				</span>
				{#if periodInfo.isCurrentMonth}
					<span
						class="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400"
					>
						Bulan Berjalan (Hari ke-{periodInfo.currentDayOfMonth}/{periodInfo.totalDaysInMonth})
					</span>
				{/if}
			</div>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Analisis menyeluruh seluruh tipe transaksi ({analytics.totalTransactionsCount} mutasi tercatat)
				dengan pembanding
				<span class="font-medium text-[#F2F0EA]">{periodInfo.comparisonLabel}</span>.
			</p>
		</div>

		<!-- Filter Controls -->
		<div class="flex flex-wrap items-center gap-2.5">
			<!-- Prev / Month Picker / Next -->
			<div class="flex h-10 items-center gap-1 rounded-xl border border-white/10 bg-[#15151A] px-1">
				<button
					type="button"
					onclick={() => navigateWithFilters({ period: shiftPeriodKey(selectedPeriod, -1) })}
					class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
					title="Bulan Sebelumnya"
					aria-label="Bulan Sebelumnya"
				>
					<Icon name="chevron_left" size={18} />
				</button>

				<Input
					id="analytics-period"
					type="month"
					bind:value={selectedPeriod}
					onchange={() => navigateWithFilters({ period: selectedPeriod })}
					className="h-8 w-36 border-0 bg-transparent px-2 text-xs"
				/>

				<button
					type="button"
					onclick={() => navigateWithFilters({ period: shiftPeriodKey(selectedPeriod, 1) })}
					class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
					title="Bulan Berikutnya"
					aria-label="Bulan Berikutnya"
				>
					<Icon name="chevron_right" size={18} />
				</button>
			</div>

			<!-- Quick Month Chips -->
			<div
				class="flex h-10 items-center gap-1 rounded-xl border border-white/10 bg-[#15151A] p-1 text-xs"
			>
				<button
					type="button"
					onclick={() => navigateWithFilters({ period: thisMonthKey })}
					class="h-8 cursor-pointer rounded-lg px-2.5 font-medium transition-colors {selectedPeriod ===
					thisMonthKey
						? 'bg-[#C9A96A] text-[#14110A]'
						: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
				>
					Bulan Ini
				</button>
				<button
					type="button"
					onclick={() => navigateWithFilters({ period: lastMonthKey })}
					class="h-8 cursor-pointer rounded-lg px-2.5 font-medium transition-colors {selectedPeriod ===
					lastMonthKey
						? 'bg-[#C9A96A] text-[#14110A]'
						: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
				>
					Bulan Lalu
				</button>
			</div>

			<!-- Account Filter -->
			<div class="w-full sm:w-64">
				<Select
					id="analytics-account-filter"
					bind:value={selectedAccountId}
					options={accountFilterOptions}
					onchange={() => navigateWithFilters({ accountId: selectedAccountId })}
					className="text-xs"
				/>
			</div>

			<!-- Comparison Mode -->
			<div
				class="flex h-10 items-center gap-1 rounded-xl border border-white/10 bg-[#15151A] p-1 text-xs"
			>
				<button
					type="button"
					onclick={() => navigateWithFilters({ compare: 'MOM' })}
					class="h-8 cursor-pointer rounded-lg px-2.5 font-medium transition-colors {selectedCompareMode ===
					'MOM'
						? 'bg-white/10 text-[#DFC18A]'
						: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
				>
					vs Bulan Lalu
				</button>
				<button
					type="button"
					onclick={() => navigateWithFilters({ compare: 'AVG_3M' })}
					class="h-8 cursor-pointer rounded-lg px-2.5 font-medium transition-colors {selectedCompareMode ===
					'AVG_3M'
						? 'bg-white/10 text-[#DFC18A]'
						: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
				>
					vs Rata-rata 3 Bln
				</button>
			</div>
		</div>
	</div>

	<!-- Available Months Quick Strip -->
	{#if analytics.availablePeriods.length > 0}
		<div class="flex flex-wrap items-center gap-1.5 text-xs">
			<span class="mr-1 text-[11px] font-semibold tracking-wider text-[#5E5B66] uppercase">
				Bulan dengan Transaksi:
			</span>
			{#each analytics.availablePeriods.slice(0, 8) as pk (pk)}
				<button
					type="button"
					onclick={() => navigateWithFilters({ period: pk })}
					class="cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all {pk ===
					selectedPeriod
						? 'border-[#C9A96A] bg-[#C9A96A]/15 text-[#DFC18A]'
						: 'border-white/10 bg-white/[0.02] text-[#8E8B96] hover:border-white/20 hover:text-[#F2F0EA]'}"
				>
					{formatPeriodLabelIndonesian(pk, true)}
				</button>
			{/each}
		</div>
	{/if}

	<!-- Empty State when Selected Month has Zero Transactions -->
	{#if analytics.totalTransactionsCount === 0}
		<Card className="p-6">
			<EmptyStateAlert
				title="Belum Ada Transaksi di {periodInfo.periodLabel}"
				description="Tidak ada catatan pemasukan, pengeluaran, transfer, maupun mutasi utang/piutang pada periode dan filter rekening yang dipilih."
				icon="analytics"
			>
				{#snippet actionSnippet()}
					<div class="flex flex-wrap items-center justify-center gap-2">
						{#if analytics.availablePeriods.length > 0 && analytics.availablePeriods[0] !== selectedPeriod}
							<button
								type="button"
								onclick={() => navigateWithFilters({ period: analytics.availablePeriods[0] })}
								class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#C9A96A] px-4 py-2 text-xs font-semibold text-[#14110A] transition-colors hover:bg-[#DFC18A]"
							>
								<Icon name="history" size={16} />
								<span>
									Lihat {formatPeriodLabelIndonesian(analytics.availablePeriods[0])}
								</span>
							</button>
						{/if}
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
						<a href={`${resolve('/transactions')}?month=${selectedPeriod}`}
							class="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-[#F2F0EA] transition-colors hover:bg-white/10"
						>
							<Icon name="receipt_long" size={16} />
							<span>Buka Daftar Transaksi</span>
						</a>
					</div>
				{/snippet}
			</EmptyStateAlert>
		</Card>
	{/if}

	<!-- 2. Executive KPI Row (4 Primary Cards) -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<MetricCard
			title="Pemasukan Operasional"
			amount={formatRupiahFull(kpis.income.current)}
			icon="arrow_downward"
			deltaText={formatDeltaLabel(
				kpis.income.deltaAmount,
				kpis.income.deltaPercent,
				selectedCompareMode === 'AVG_3M' ? 'vs 3M' : periodInfo.isMtdComparison ? 'MTD' : 'MoM'
			)}
			deltaType={resolveDeltaType(kpis.income.deltaAmount, false)}
			iconColorStyle="green"
		/>

		<MetricCard
			title="Pengeluaran Operasional"
			amount={formatRupiahFull(kpis.expense.current)}
			icon="arrow_upward"
			deltaText={formatDeltaLabel(
				kpis.expense.deltaAmount,
				kpis.expense.deltaPercent,
				selectedCompareMode === 'AVG_3M' ? 'vs 3M' : periodInfo.isMtdComparison ? 'MTD' : 'MoM'
			)}
			deltaType={resolveDeltaType(kpis.expense.deltaAmount, true)}
			iconColorStyle="red"
		/>

		<MetricCard
			title="Surplus & Rasio Tabungan"
			amount={formatRupiahFull(kpis.operatingSurplus.current)}
			icon="savings"
			deltaText="Rasio Tabungan {kpis.savingsRatePercent}%{kpis.projectedMonthlyExpense !== null
				? ` • Est. Keluar ${formatRupiahFull(kpis.projectedMonthlyExpense)}`
				: ''}"
			deltaType={kpis.operatingSurplus.current > 0
				? 'positive'
				: kpis.operatingSurplus.current < 0
					? 'negative'
					: 'neutral'}
			iconColorStyle="gold"
		/>

		<MetricCard
			title="Net Cashflow Total"
			amount={formatRupiahFull(kpis.netCashflow.current)}
			icon="account_balance"
			deltaText="Utang/Piutang {formatRupiahFull(
				kpis.debtAndReceivableVolume
			)} • Transfer {formatRupiahFull(kpis.transferVolume.current)}"
			deltaType={kpis.netCashflow.current > 0
				? 'positive'
				: kpis.netCashflow.current < 0
					? 'negative'
					: 'neutral'}
			iconColorStyle="plain"
		/>
	</div>

	<!-- 3. All 6 Transaction Types Breakdown -->
	<AnalyticsTransactionTypesGrid
		periodKey={selectedPeriod}
		typeBreakdown={analytics.typeBreakdown}
	/>

	<!-- 4. Trend Charts Grid (Multi-Month Trend + Daily Velocity) -->
	<div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
		<!-- Multi-Month Trend -->
		<Card className="p-5">
			<div class="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
				<div>
					<h3 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
						<Icon name="bar_chart" size={18} className="text-[#C9A96A]" />
						<span>Tren Arus Kas {selectedTrendMonths} Bulan</span>
					</h3>
					<p class="mt-0.5 text-[11px] text-[#8E8B96]">
						Klik batang bulan pada grafik untuk berpindah periode analitik.
					</p>
				</div>

				<div class="flex flex-wrap items-center gap-1.5 text-[11px]">
					<button
						type="button"
						onclick={() => (trendIncludeFinancing = !trendIncludeFinancing)}
						class="cursor-pointer rounded-lg border px-2.5 py-1 font-medium transition-colors {trendIncludeFinancing
							? 'border-[#C9A96A]/40 bg-[#C9A96A]/15 text-[#DFC18A]'
							: 'border-white/10 bg-white/5 text-[#8E8B96] hover:text-[#F2F0EA]'}"
					>
						{trendIncludeFinancing ? 'Mode: Total Kas (+Utang/Piutang)' : 'Mode: Operasional'}
					</button>

					<div class="flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
						<button
							type="button"
							onclick={() => navigateWithFilters({ trend: 6 })}
							class="cursor-pointer rounded-md px-2 py-0.5 font-semibold {selectedTrendMonths === 6
								? 'bg-[#C9A96A] text-[#14110A]'
								: 'text-[#8E8B96]'}"
						>
							6B
						</button>
						<button
							type="button"
							onclick={() => navigateWithFilters({ trend: 12 })}
							class="cursor-pointer rounded-md px-2 py-0.5 font-semibold {selectedTrendMonths === 12
								? 'bg-[#C9A96A] text-[#14110A]'
								: 'text-[#8E8B96]'}"
						>
							12B
						</button>
					</div>
				</div>
			</div>

			<CashflowTrendChart
				trendData={analytics.monthlyTrend}
				selectedPeriodKey={selectedPeriod}
				includeDebtAndReceivable={trendIncludeFinancing}
				onselectperiod={(pk: string) => navigateWithFilters({ period: pk })}
			/>
		</Card>

		<!-- Daily Velocity & Cumulative Pace -->
		<Card className="p-5">
			<div class="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
				<div>
					<h3 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
						<Icon name="show_chart" size={18} className="text-[#C9A96A]" />
						<span>Aktivitas Harian ({periodInfo.periodLabel})</span>
					</h3>
					<p class="mt-0.5 text-[11px] text-[#8E8B96]">
						{dailyChartMode === 'daily'
							? 'Pemasukan, pengeluaran, dan utang/piutang per tanggal.'
							: 'Laju pengeluaran kumulatif dibandingkan bulan lalu & batas budget.'}
					</p>
				</div>

				<div class="flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-[11px]">
					<button
						type="button"
						onclick={() => (dailyChartMode = 'daily')}
						class="cursor-pointer rounded-md px-2.5 py-1 font-semibold {dailyChartMode === 'daily'
							? 'bg-[#C9A96A] text-[#14110A]'
							: 'text-[#8E8B96]'}"
					>
						Harian
					</button>
					<button
						type="button"
						onclick={() => (dailyChartMode = 'cumulative')}
						class="cursor-pointer rounded-md px-2.5 py-1 font-semibold {dailyChartMode ===
						'cumulative'
							? 'bg-[#C9A96A] text-[#14110A]'
							: 'text-[#8E8B96]'}"
					>
						Kumulatif
					</button>
				</div>
			</div>

			<DailyVelocityChart
				dailySeries={analytics.dailySeries}
				mode={dailyChartMode}
				totalBudgetAllocated={kpis.totalBudgetAllocated}
				comparisonLabel={formatPeriodLabelIndonesian(shiftPeriodKey(selectedPeriod, -1), true)}
			/>
		</Card>
	</div>

	<!-- 5. Category Donut + Interactive List & Behavioral Structure -->
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
		<!-- Donut + Companion List (2 cols) -->
		<Card className="p-5 lg:col-span-2">
			<div class="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
				<div>
					<h3 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
						<Icon name="donut_large" size={18} className="text-[#C9A96A]" />
						<span>Distribusi Kategori</span>
					</h3>
					<p class="mt-0.5 text-[11px] text-[#8E8B96]">
						Menampilkan Top 5 kategori + Lainnya pada grafik donat, lengkap dengan rincian MoM.
					</p>
				</div>

				<div class="flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-xs">
					<button
						type="button"
						onclick={() => {
							activeCategoryTab = 'EXPENSE';
							highlightedCategoryIdx = null;
						}}
						class="cursor-pointer rounded-md px-3 py-1 font-semibold {activeCategoryTab ===
						'EXPENSE'
							? 'bg-red-500/20 text-red-400'
							: 'text-[#8E8B96]'}"
					>
						Pengeluaran
					</button>
					<button
						type="button"
						onclick={() => {
							activeCategoryTab = 'INCOME';
							highlightedCategoryIdx = null;
						}}
						class="cursor-pointer rounded-md px-3 py-1 font-semibold {activeCategoryTab === 'INCOME'
							? 'bg-emerald-500/20 text-emerald-400'
							: 'text-[#8E8B96]'}"
					>
						Pemasukan
					</button>
				</div>
			</div>

			{#if activeCategories.length === 0}
				<div class="py-12 text-center text-xs text-[#5E5B66]">
					Belum ada transaksi {activeCategoryTab === 'EXPENSE' ? 'pengeluaran' : 'pemasukan'} pada periode
					ini.
				</div>
			{:else}
				<div class="grid grid-cols-1 items-center gap-6 md:grid-cols-5">
					<div class="md:col-span-2">
						<CategoryDonutChart
							categories={activeCategories}
							totalAmount={activeCategoryTotal}
							centerLabel={activeCategoryTab === 'EXPENSE' ? 'Pengeluaran' : 'Pemasukan'}
							highlightedIndex={highlightedCategoryIdx}
						/>
					</div>

					<div class="space-y-2 md:col-span-3">
						{#each activeCategories as cat, idx (`${cat.categoryId || cat.name}-${idx}`)}
							{@const sharePct =
								activeCategoryTotal > 0
									? Math.round((cat.amount / activeCategoryTotal) * 1000) / 10
									: 0}
							<div
								role="button"
								tabindex="0"
								onmouseenter={() => (highlightedCategoryIdx = idx)}
								onmouseleave={() => (highlightedCategoryIdx = null)}
								onfocus={() => (highlightedCategoryIdx = idx)}
								onblur={() => (highlightedCategoryIdx = null)}
								class="flex items-center justify-between gap-3 rounded-xl border border-transparent px-3 py-2 text-xs transition-colors hover:border-white/10 hover:bg-white/[0.03]"
							>
								<div class="flex min-w-0 items-center gap-2.5">
									<span
										class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
										style="background-color: {cat.colorHex}22; color: {cat.colorHex};"
									>
										<Icon name={cat.iconName} size={15} />
									</span>
									<div class="min-w-0">
										<div class="truncate font-medium text-[#F2F0EA]">{cat.name}</div>
										<div class="text-[10px] text-[#5E5B66]">
											{cat.transactionCount}x • {sharePct}%
										</div>
									</div>
								</div>

								<div class="text-right">
									<div class="money font-semibold text-[#F2F0EA]">
										{formatRupiahFull(cat.amount)}
									</div>
									{#if cat.deltaPercent !== null}
										<div
											class="text-[10px] font-medium {activeCategoryTab === 'EXPENSE'
												? cat.deltaPercent <= 0
													? 'text-emerald-400'
													: 'text-red-400'
												: cat.deltaPercent >= 0
													? 'text-emerald-400'
													: 'text-red-400'}"
										>
											{cat.deltaPercent > 0 ? '+' : ''}{cat.deltaPercent}% vs pembanding
										</div>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</Card>

		<!-- Behavioral & Income Structure (1 col) -->
		<Card className="flex flex-col justify-between p-5">
			<div class="space-y-5">
				<h3 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
					<Icon name="psychology" size={18} className="text-[#C9A96A]" />
					<span>Struktur Perilaku Keuangan</span>
				</h3>

				<!-- Mandatory vs Optional Expense -->
				<div class="space-y-2">
					<div class="flex items-center justify-between text-xs">
						<span class="font-semibold text-[#F2F0EA]">Wajib vs Opsional (Pengeluaran)</span>
						<span class="text-[#8E8B96]">{mandatoryPct}% / {optionalPct}%</span>
					</div>
					<div class="flex h-2.5 w-full overflow-hidden rounded-full bg-white/5">
						<div
							class="h-full bg-[#C9A96A] transition-all duration-500"
							style="width: {mandatoryPct}%;"
							title="Pengeluaran Wajib"
						></div>
						<div
							class="h-full bg-sky-400 transition-all duration-500"
							style="width: {optionalPct}%;"
							title="Pengeluaran Opsional"
						></div>
					</div>
					<div class="grid grid-cols-2 gap-2 text-[11px]">
						<div>
							<span class="inline-block h-2 w-2 rounded-full bg-[#C9A96A]"></span>
							<span class="ml-1 text-[#8E8B96]">Wajib:</span>
							<span class="money ml-1 font-semibold text-[#F2F0EA]">
								{formatRupiahFull(analytics.expenseStructure.mandatoryAmount)}
							</span>
						</div>
						<div class="text-right">
							<span class="inline-block h-2 w-2 rounded-full bg-sky-400"></span>
							<span class="ml-1 text-[#8E8B96]">Opsional:</span>
							<span class="money ml-1 font-semibold text-[#F2F0EA]">
								{formatRupiahFull(analytics.expenseStructure.optionalAmount)}
							</span>
						</div>
					</div>
				</div>

				<!-- Fixed vs Variable Income -->
				<div class="space-y-2 border-t border-white/[0.07] pt-4">
					<div class="flex items-center justify-between text-xs">
						<span class="font-semibold text-[#F2F0EA]">Tetap vs Variabel (Pemasukan)</span>
						<span class="text-[#8E8B96]">{fixedIncomePct}% / {variableIncomePct}%</span>
					</div>
					<div class="flex h-2.5 w-full overflow-hidden rounded-full bg-white/5">
						<div
							class="h-full bg-emerald-400 transition-all duration-500"
							style="width: {fixedIncomePct}%;"
							title="Pemasukan Tetap"
						></div>
						<div
							class="h-full bg-teal-300 transition-all duration-500"
							style="width: {variableIncomePct}%;"
							title="Pemasukan Variabel"
						></div>
					</div>
					<div class="grid grid-cols-2 gap-2 text-[11px]">
						<div>
							<span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
							<span class="ml-1 text-[#8E8B96]">Tetap:</span>
							<span class="money ml-1 font-semibold text-[#F2F0EA]">
								{formatRupiahFull(analytics.incomeStructure.fixedAmount)}
							</span>
						</div>
						<div class="text-right">
							<span class="inline-block h-2 w-2 rounded-full bg-teal-300"></span>
							<span class="ml-1 text-[#8E8B96]">Variabel:</span>
							<span class="money ml-1 font-semibold text-[#F2F0EA]">
								{formatRupiahFull(analytics.incomeStructure.variableAmount)}
							</span>
						</div>
					</div>

					{#if analytics.incomeStructure.targetIncomeFix + analytics.incomeStructure.targetIncomePot > 0}
						{@const totalTarget =
							analytics.incomeStructure.targetIncomeFix + analytics.incomeStructure.targetIncomePot}
						{@const targetPct = Math.round((kpis.income.current / totalTarget) * 100)}
						<div class="mt-2 rounded-xl bg-white/[0.03] px-3 py-2 text-[11px] text-[#8E8B96]">
							Target Pemasukan Periode:
							<span class="money font-semibold text-[#DFC18A]">
								{formatRupiahFull(totalTarget)}
							</span>
							({targetPct}% tercapai)
						</div>
					{/if}
				</div>
			</div>

			<div class="mt-5 border-t border-white/[0.07] pt-3">
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={`${resolve('/reports')}?period=${selectedPeriod}`}
					class="flex items-center justify-between text-xs font-medium text-[#DFC18A] hover:underline"
				>
					<span>Ekspor Rekap PDF Periode {selectedPeriod}</span>
					<Icon name="picture_as_pdf" size={16} />
				</a>
			</div>
		</Card>
	</div>

	<!-- 6. Account Flows, Transfer Routes, Budget Realization & Top Expenses -->
	<AnalyticsAccountBudgetPanel
		periodKey={selectedPeriod}
		accountFlows={analytics.accountFlows}
		transferRoutes={analytics.transferRoutes}
		expenseCategories={analytics.expenseCategories}
		topExpenses={analytics.topExpenses}
		topDescriptions={analytics.topDescriptions}
	/>
</div>
