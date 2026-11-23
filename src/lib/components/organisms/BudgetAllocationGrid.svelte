<script lang="ts">
  import { Icon } from '../atoms';
  import type { BudgetAllocationCardItem } from './organisms.types';

  interface BudgetAllocationGridProperties {
    allocations: BudgetAllocationCardItem[];
    autoSweepTargetAccountName?: string | null;
  }

  const {
    allocations,
    autoSweepTargetAccountName = null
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

<div class="space-y-3.5 w-full">
  <!-- Auto-sweep Info Banner if remaining budget exists -->
  {#if autoSweepTargetAccountName && remainingBudget > 0}
    <div class="p-3.5 rounded-2xl bg-[#C9A96A]/10 border border-dashed border-[#C9A96A]/35 text-[#DFC18A] flex items-start sm:items-center gap-3 text-xs leading-relaxed">
      <div class="w-8 h-8 rounded-xl bg-[#C9A96A]/20 text-[#DFC18A] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
        <Icon name="savings" size={18} />
      </div>
      <div class="min-w-0 flex-1">
        Sisa kuota anggaran bulan ini sebesar <b class="money text-[#F2F0EA] font-semibold">{formatRupiah(remainingBudget)}</b> dipersiapkan untuk auto-sweep otomatis ke <b class="text-[#DFC18A]">{autoSweepTargetAccountName}</b> pada penutupan buku.
      </div>
    </div>
  {:else if !autoSweepTargetAccountName && remainingBudget > 0}
    <div class="p-3.5 rounded-2xl bg-white/[0.03] border border-dashed border-white/10 text-[#8E8B96] flex items-start sm:items-center gap-3 text-xs leading-relaxed">
      <div class="w-8 h-8 rounded-xl bg-white/[0.05] text-[#8E8B96] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
        <Icon name="info" size={18} />
      </div>
      <div class="min-w-0 flex-1">
        Auto-sweep belum aktif untuk periode ini. Sisa kuota <b class="money text-[#F2F0EA] font-semibold">{formatRupiah(remainingBudget)}</b> belum memiliki rekening tujuan pemindahan otomatis.
      </div>
    </div>
  {/if}

  <!-- 1-Column Budget Cards Stack (Clean, spacious, zero-overlap layout) -->
  <div class="flex flex-col gap-3 w-full">
    {#each allocations as allocationItem (allocationItem.id)}
      {@const percentageUsed = allocationItem.allocatedAmount > 0
        ? Math.min(100, Math.round((allocationItem.spentAmount / allocationItem.allocatedAmount) * 100))
        : 0}
      {@const progressColor =
        percentageUsed >= 100
          ? 'bg-rose-500'
          : percentageUsed >= 85
          ? 'bg-amber-400'
          : 'bg-emerald-400'}

      <div class="p-3.5 rounded-2xl bg-[#141419] border border-white/10 hover:border-white/20 transition-all flex flex-col gap-2.5 w-full shadow-xs">
        <!-- Row 1: Icon, Category Name, Sub-type, and Status Badge -->
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <div
              class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
              style="background-color: {allocationItem.colorHex}22; color: {allocationItem.colorHex}; border: 1px solid {allocationItem.colorHex}40;"
            >
              <Icon name={allocationItem.iconName} size={18} />
            </div>
            <div class="min-w-0">
              <h3 class="font-semibold text-sm text-[#F2F0EA] truncate leading-tight" title={allocationItem.categoryName}>
                {allocationItem.categoryName}
              </h3>
              <p class="text-[10px] uppercase font-bold tracking-wider text-[#8E8B96] mt-0.5">
                {allocationItem.categoryType === 'MANDATORY' ? 'Pos Wajib • Bulanan' : 'Pos Opsional • Bulanan'}
              </p>
            </div>
          </div>

          <!-- Status Badge -->
          {#if percentageUsed >= 100}
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 shrink-0">
              <Icon name="warning" size={12} />
              <span>Overbudget</span>
            </span>
          {:else if percentageUsed >= 85}
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 shrink-0">
              <span>Mendekati Limit</span>
            </span>
          {:else}
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
              <span>Aman</span>
            </span>
          {/if}
        </div>

        <!-- Row 2: Progress Bar -->
        <div class="w-full h-2 rounded-full bg-white/5 overflow-hidden">
          <div
            class="h-full rounded-full transition-all duration-300 {progressColor}"
            style="width: {percentageUsed}%;"
          ></div>
        </div>

        <!-- Row 3: Spent / Limit Bulanan and Sisa Kuota (Clear, Separated, Zero Overlap) -->
        <div class="flex items-center justify-between text-xs pt-0.5">
          <div class="flex items-center gap-1.5 text-[#F2F0EA] font-semibold min-w-0">
            <span class="money">{formatRupiah(allocationItem.spentAmount)}</span>
            <span class="text-[#5E5B66] font-normal">/</span>
            <span class="text-[#8E8B96] font-normal money">{formatRupiah(allocationItem.allocatedAmount)}</span>
          </div>

          <div class="text-right text-[11px] text-[#8E8B96] shrink-0">
            Sisa: <b class="text-[#DFC18A] money font-medium">{formatRupiah(Math.max(0, allocationItem.allocatedAmount - allocationItem.spentAmount))}</b>
            <span class="text-[#5E5B66] ml-1 font-semibold">({percentageUsed}%)</span>
          </div>
        </div>
      </div>
    {/each}
  </div>
</div>
