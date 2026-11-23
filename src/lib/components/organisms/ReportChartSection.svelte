<script lang="ts">
  import { Card, Icon } from '../atoms';
  import type { CategoryReportItem } from './organisms.types';

  interface ReportChartSectionProperties {
    totalIncome: number;
    totalExpense: number;
    categoryBreakdown: CategoryReportItem[];
  }

  const {
    totalIncome,
    totalExpense,
    categoryBreakdown
  }: ReportChartSectionProperties = $props();

  function formatRupiah(numericAmount: number): string {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(numericAmount);
  }

  const netSavings = $derived(totalIncome - totalExpense);
  const savingsRate = $derived(totalIncome > 0 ? Math.max(0, Math.round((netSavings / totalIncome) * 100)) : 0);
  const maxCategoryAmount = $derived(categoryBreakdown.length > 0 ? Math.max(...categoryBreakdown.map((item) => item.amount)) : 1);
</script>

<div class="space-y-5">
  <!-- Summary Cards -->
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <Card className="p-4">
      <span class="text-xs uppercase tracking-wider text-[#8E8B96] font-semibold">Total Pemasukan</span>
      <div class="text-xl font-semibold font-display text-emerald-400 mt-1 money">
        +{formatRupiah(totalIncome)}
      </div>
    </Card>

    <Card className="p-4">
      <span class="text-xs uppercase tracking-wider text-[#8E8B96] font-semibold">Total Pengeluaran</span>
      <div class="text-xl font-semibold font-display text-red-400 mt-1 money">
        −{formatRupiah(totalExpense)}
      </div>
    </Card>

    <Card className="p-4">
      <span class="text-xs uppercase tracking-wider text-[#8E8B96] font-semibold">Rasio Tabungan</span>
      <div class="text-xl font-semibold font-display text-[#DFC18A] mt-1">
        {savingsRate}%
      </div>
    </Card>
  </div>

  <!-- Category Expense Bars -->
  <Card className="p-5">
    <div class="flex items-center justify-between mb-4">
      <h4 class="text-sm font-semibold text-[#F2F0EA] font-display">Proporsi Pengeluaran per Kategori</h4>
      <span class="text-xs text-[#5E5B66]">{categoryBreakdown.length} Kategori</span>
    </div>

    {#if categoryBreakdown.length === 0}
      <div class="py-8 text-center text-xs text-[#5E5B66]">
        Belum ada pengeluaran pada periode ini.
      </div>
    {:else}
      <div class="space-y-3">
        {#each categoryBreakdown as categoryItem (categoryItem.name)}
          {@const proportionPercentage = totalExpense > 0 ? Math.round((categoryItem.amount / totalExpense) * 100) : 0}
          {@const barWidthPercentage = maxCategoryAmount > 0 ? Math.round((categoryItem.amount / maxCategoryAmount) * 100) : 0}

          <div class="flex items-center gap-3 text-xs">
            <div class="w-32 sm:w-40 flex items-center gap-2 truncate flex-none">
              <span
                class="w-6 h-6 rounded-lg flex items-center justify-center flex-none"
                style="background-color: {categoryItem.colorHex}22; color: {categoryItem.colorHex};"
              >
                <Icon name={categoryItem.iconName} size={14} />
              </span>
              <span class="font-medium text-[#F2F0EA] truncate">{categoryItem.name}</span>
            </div>

            <div class="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-[#C9A96A] to-[#DFC18A]"
                style="width: {barWidthPercentage}%;"
              ></div>
            </div>

            <div class="w-24 text-right font-semibold text-[#F2F0EA] flex-none money">
              {formatRupiah(categoryItem.amount)}
            </div>

            <div class="w-10 text-right text-[#5E5B66] flex-none">
              {proportionPercentage}%
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </Card>
</div>
