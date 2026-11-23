<script lang="ts">
	import { Card, Icon } from '../atoms';
	import type { CategoryReportItem } from './organisms.types';

	interface ReportChartSectionProperties {
		totalIncome: number;
		totalExpense: number;
		categoryBreakdown: CategoryReportItem[];
	}

	const { totalIncome, totalExpense, categoryBreakdown }: ReportChartSectionProperties = $props();

	function formatRupiah(numericAmount: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}).format(numericAmount);
	}

	const netSavings = $derived(totalIncome - totalExpense);
	const savingsRate = $derived(
		totalIncome > 0 ? Math.max(0, Math.round((netSavings / totalIncome) * 100)) : 0
	);
	const maxCategoryAmount = $derived(
		categoryBreakdown.length > 0 ? Math.max(...categoryBreakdown.map((item) => item.amount)) : 1
	);
</script>

<div class="space-y-5">
	<!-- Summary Cards -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
		<Card className="p-4">
			<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
				Total Pemasukan
			</span>
			<div class="money mt-1 font-display text-xl font-semibold text-emerald-400">
				+{formatRupiah(totalIncome)}
			</div>
		</Card>

		<Card className="p-4">
			<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
				Total Pengeluaran
			</span>
			<div class="money mt-1 font-display text-xl font-semibold text-red-400">
				−{formatRupiah(totalExpense)}
			</div>
		</Card>

		<Card className="p-4">
			<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
				Rasio Tabungan
			</span>
			<div class="mt-1 font-display text-xl font-semibold text-[#DFC18A]">
				{savingsRate}%
			</div>
		</Card>
	</div>

	<!-- Category Expense Bars -->
	<Card className="p-5">
		<div class="mb-4 flex items-center justify-between">
			<h4 class="font-display text-sm font-semibold text-[#F2F0EA]">
				Proporsi Pengeluaran per Kategori
			</h4>
			<span class="text-xs text-[#5E5B66]">{categoryBreakdown.length} Kategori</span>
		</div>

		{#if categoryBreakdown.length === 0}
			<div class="py-8 text-center text-xs text-[#5E5B66]">
				Belum ada pengeluaran pada periode ini.
			</div>
		{:else}
			<div class="space-y-3">
				{#each categoryBreakdown as categoryItem (categoryItem.name)}
					{@const proportionPercentage =
						totalExpense > 0 ? Math.round((categoryItem.amount / totalExpense) * 100) : 0}
					{@const barWidthPercentage =
						maxCategoryAmount > 0 ? Math.round((categoryItem.amount / maxCategoryAmount) * 100) : 0}

					<div class="flex items-center gap-3 text-xs">
						<div class="flex w-32 flex-none items-center gap-2 truncate sm:w-40">
							<span
								class="flex h-6 w-6 flex-none items-center justify-center rounded-lg"
								style="background-color: {categoryItem.colorHex}22; color: {categoryItem.colorHex};"
							>
								<Icon name={categoryItem.iconName} size={14} />
							</span>
							<span class="truncate font-medium text-[#F2F0EA]">{categoryItem.name}</span>
						</div>

						<div class="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
							<div
								class="h-full rounded-full bg-gradient-to-r from-[#C9A96A] to-[#DFC18A] transition-all duration-500"
								style="width: {barWidthPercentage}%;"
							></div>
						</div>

						<div class="money w-24 flex-none text-right font-semibold text-[#F2F0EA]">
							{formatRupiah(categoryItem.amount)}
						</div>

						<div class="w-10 flex-none text-right text-[#5E5B66]">
							{proportionPercentage}%
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</Card>
</div>
