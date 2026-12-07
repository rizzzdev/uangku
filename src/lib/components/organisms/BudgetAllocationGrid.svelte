<script lang="ts">
	import { Icon } from '../atoms';
	import type { BudgetAllocationCardItem } from './organisms.types';

	interface BudgetAllocationGridProperties {
		allocations: BudgetAllocationCardItem[];
		autoSweepTargetAccountName?: string | null;
		oneditallocation?: (allocationItem: BudgetAllocationCardItem) => void;
		ondeleteallocation?: (allocationItem: BudgetAllocationCardItem) => void;
	}

	const {
		allocations,
		autoSweepTargetAccountName = null,
		oneditallocation,
		ondeleteallocation
	}: BudgetAllocationGridProperties = $props();

	function formatRupiah(numericAmount: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}).format(numericAmount);
	}

	const totalAllocated = $derived(allocations.reduce((sum, item) => sum + item.allocatedAmount, 0));
	const totalSpent = $derived(allocations.reduce((sum, item) => sum + item.spentAmount, 0));
	const remainingBudget = $derived(Math.max(0, totalAllocated - totalSpent));
</script>

<div class="w-full space-y-3.5">
	<!-- Auto-sweep Info Banner if remaining budget exists -->
	{#if autoSweepTargetAccountName && remainingBudget > 0}
		<div
			class="flex items-start gap-3 rounded-2xl border border-dashed border-[#C9A96A]/35 bg-[#C9A96A]/10 p-3.5 text-xs leading-relaxed text-[#DFC18A] sm:items-center"
		>
			<div
				class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#C9A96A]/20 text-[#DFC18A] sm:mt-0"
			>
				<Icon name="savings" size={18} />
			</div>
			<div class="min-w-0 flex-1">
				Sisa kuota anggaran bulan ini sebesar <b class="money font-semibold text-[#F2F0EA]">
					{formatRupiah(remainingBudget)}
				</b>
				dipersiapkan untuk auto-sweep otomatis ke
				<b class="text-[#DFC18A]">{autoSweepTargetAccountName}</b> pada penutupan buku.
			</div>
		</div>
	{:else if !autoSweepTargetAccountName && remainingBudget > 0}
		<div
			class="flex items-start gap-3 rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-3.5 text-xs leading-relaxed text-[#8E8B96] sm:items-center"
		>
			<div
				class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-[#8E8B96] sm:mt-0"
			>
				<Icon name="info" size={18} />
			</div>
			<div class="min-w-0 flex-1">
				Auto-sweep belum aktif untuk periode ini. Sisa kuota <b
					class="money font-semibold text-[#F2F0EA]"
				>
					{formatRupiah(remainingBudget)}
				</b> belum memiliki rekening tujuan pemindahan otomatis.
			</div>
		</div>
	{/if}

	<!-- 1-Column Budget Cards Stack (Clean, spacious, zero-overlap layout) -->
	<div class="flex w-full flex-col gap-3">
		{#each allocations as allocationItem (allocationItem.id)}
			{@const percentageUsed =
				allocationItem.allocatedAmount > 0
					? Math.min(
							100,
							Math.round((allocationItem.spentAmount / allocationItem.allocatedAmount) * 100)
						)
					: 0}
			{@const progressColor =
				percentageUsed >= 100
					? 'bg-rose-500'
					: percentageUsed >= 85
						? 'bg-amber-400'
						: 'bg-emerald-400'}

			<div
				class="flex w-full flex-col gap-2.5 rounded-2xl border border-white/10 bg-[#141419] p-3.5 shadow-xs transition-all hover:border-white/20"
			>
				<!-- Row 1: Icon, Category Name, Sub-type, and Status Badge -->
				<div class="flex items-center justify-between gap-3">
					<div class="flex min-w-0 items-center gap-2.5">
						<div
							class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs"
							style="background-color: {allocationItem.colorHex}22; color: {allocationItem.colorHex}; border: 1px solid {allocationItem.colorHex}40;"
						>
							<Icon name={allocationItem.iconName} size={18} />
						</div>
						<div class="min-w-0">
							<h3
								class="truncate text-sm leading-tight font-semibold text-[#F2F0EA]"
								title={allocationItem.categoryName}
							>
								{allocationItem.categoryName}
							</h3>
							<p class="mt-0.5 text-[10px] font-bold tracking-wider text-[#8E8B96] uppercase">
								{allocationItem.categoryType === 'MANDATORY'
									? 'Pos Wajib • Bulanan'
									: 'Pos Opsional • Bulanan'}
							</p>
						</div>
					</div>

					<!-- Status Badge & Action Controls -->
					<div class="flex shrink-0 items-center gap-1.5">
						{#if percentageUsed >= 100}
							<span
								class="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-400"
							>
								<Icon name="warning" size={12} />
								<span>Overbudget</span>
							</span>
						{:else if percentageUsed >= 85}
							<span
								class="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-400"
							>
								<span>Mendekati Limit</span>
							</span>
						{:else}
							<span
								class="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400"
							>
								<span>Aman</span>
							</span>
						{/if}

						{#if oneditallocation}
							<button
								type="button"
								onclick={() => oneditallocation(allocationItem)}
								class="rounded-lg p-1 text-[#8E8B96] transition-colors hover:bg-white/10 hover:text-[#DFC18A]"
								title="Edit Kuota Pos"
							>
								<Icon name="edit" size={15} />
							</button>
						{/if}

						{#if ondeleteallocation}
							<button
								type="button"
								onclick={() => ondeleteallocation(allocationItem)}
								class="rounded-lg p-1 text-[#5E5B66] transition-colors hover:bg-rose-500/10 hover:text-rose-400"
								title="Hapus Pos Anggaran"
							>
								<Icon name="delete_outline" size={16} />
							</button>
						{/if}
					</div>
				</div>

				<!-- Row 2: Progress Bar -->
				<div class="h-2 w-full overflow-hidden rounded-full bg-white/5">
					<div
						class="h-full rounded-full transition-all duration-300 {progressColor}"
						style="width: {percentageUsed}%;"
					></div>
				</div>

				<!-- Row 3: Spent / Limit Bulanan and Sisa Kuota (Clear, Separated, Zero Overlap) -->
				<div class="flex items-center justify-between pt-0.5 text-xs">
					<div class="flex min-w-0 items-center gap-1.5 font-semibold text-[#F2F0EA]">
						<span class="money">{formatRupiah(allocationItem.spentAmount)}</span>
						<span class="font-normal text-[#5E5B66]">/</span>
						<span class="money font-normal text-[#8E8B96]">
							{formatRupiah(allocationItem.allocatedAmount)}
						</span>
					</div>

					<div class="shrink-0 text-right text-[11px] text-[#8E8B96]">
						Sisa: <b class="money font-medium text-[#DFC18A]">
							{formatRupiah(
								Math.max(0, allocationItem.allocatedAmount - allocationItem.spentAmount)
							)}
						</b>
						<span class="ml-1 font-semibold text-[#5E5B66]">({percentageUsed}%)</span>
					</div>
				</div>
			</div>
		{/each}
	</div>
</div>
