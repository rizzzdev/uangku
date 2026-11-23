<script lang="ts">
  import { Badge, Button, Icon, ShimmerSkeleton } from '../atoms';
  import { EmptyStateAlert, ErrorBanner } from '../molecules';
  import type { TransactionItemView } from './organisms.types';

  interface TransactionTableProperties {
    transactions: TransactionItemView[];
    isLoading?: boolean;
    errorMessage?: string;
    onretry?: () => void;
    onopenadd?: () => void;
    ondelete?: (transactionId: string) => void;
  }

  const {
    transactions,
    isLoading = false,
    errorMessage = '',
    onretry,
    onopenadd,
    ondelete
  }: TransactionTableProperties = $props();

  function formatRupiah(numericAmount: number): string {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(numericAmount);
  }

  function formatDateStandard(isoDateString: string): string {
    const parsedDate = new Date(isoDateString);
    return parsedDate.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  const typeConfigMap = {
    INCOME: { label: 'Pemasukan', badge: 'income' as const, sign: '+', colorClass: 'text-emerald-400' },
    EXPENSE: { label: 'Pengeluaran', badge: 'expense' as const, sign: '−', colorClass: 'text-red-400' },
    TRANSFER: { label: 'Transfer', badge: 'transfer' as const, sign: '', colorClass: 'text-[#DFC18A]' },
    DEBT_PAYMENT: { label: 'Cicilan Utang', badge: 'debt_payment' as const, sign: '−', colorClass: 'text-amber-400' }
  };
</script>

<div class="w-full">
  <!-- 1. ERROR STATE -->
  {#if errorMessage}
    <div class="py-4">
      <ErrorBanner {errorMessage} {onretry} />
    </div>

  <!-- 2. LOADING STATE -->
  {:else if isLoading}
    <div class="space-y-3 p-4">
      {#each [1, 2, 3, 4, 5] as skeletonIndex (skeletonIndex)}
        <div class="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
          <div class="flex items-center gap-3">
            <ShimmerSkeleton height="h-10" width="w-10" rounded="rounded-xl" />
            <div class="space-y-1.5">
              <ShimmerSkeleton height="h-4" width="w-32" />
              <ShimmerSkeleton height="h-3" width="w-20" />
            </div>
          </div>
          <ShimmerSkeleton height="h-5" width="w-24" />
        </div>
      {/each}
    </div>

  <!-- 3. EMPTY STATE -->
  {:else if transactions.length === 0}
    <div class="py-8">
      <EmptyStateAlert
        title="Belum Ada Transaksi"
        description="Belum ada riwayat transaksi yang tercatat untuk periode atau kriteria filter yang Anda pilih."
        icon="receipt_long"
      >
        {#snippet actionSnippet()}
          {#if onopenadd}
            <Button variant="primary" onclick={onopenadd} className="text-xs">
              <Icon name="add" size={16} />
              <span>Catat Transaksi Pertama</span>
            </Button>
          {/if}
        {/snippet}
      </EmptyStateAlert>
    </div>

  <!-- 4. POPULATED STATE -->
  {:else}
    <!-- Desktop View (>= 768px): Tabular Grid -->
    <div class="hidden md:block overflow-x-auto">
      <table class="w-full text-left border-collapse text-sm">
        <thead>
          <tr class="border-b border-white/[0.07] text-[#5E5B66] text-xs font-semibold uppercase tracking-wider">
            <th class="py-3 px-4">Transaksi</th>
            <th class="py-3 px-4">Kategori</th>
            <th class="py-3 px-4">Rekening</th>
            <th class="py-3 px-4">Tanggal</th>
            <th class="py-3 px-4 text-right">Nominal</th>
            <th class="py-3 px-4 text-center">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/[0.04]">
          {#each transactions as transactionItem (transactionItem.id)}
            {@const config = typeConfigMap[transactionItem.type]}
            <tr class="hover:bg-white/[0.02] transition-colors group">
              <td class="py-3.5 px-4">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-xl flex items-center justify-center flex-none bg-white/5 text-[#8E8B96]">
                    <Icon name={transactionItem.type === 'INCOME' ? 'arrow_downward' : transactionItem.type === 'EXPENSE' ? 'arrow_upward' : 'swap_horiz'} size={18} />
                  </div>
                  <div class="min-w-0">
                    <div class="font-medium text-[#F2F0EA] truncate max-w-xs">{transactionItem.description}</div>
                    <div class="flex items-center gap-1.5 mt-0.5">
                      <Badge variant={config.badge} text={config.label} />
                      {#if transactionItem.receiptPath}
                        <span class="inline-flex items-center gap-1 text-[11px] text-[#C9A96A] bg-[#C9A96A]/10 px-1.5 py-0.5 rounded" title="Bukti struk tersimpan">
                          <Icon name="image" size={12} />
                          <span>Struk</span>
                        </span>
                      {/if}
                    </div>
                  </div>
                </div>
              </td>
              <td class="py-3.5 px-4 text-[#8E8B96]">
                {transactionItem.categoryName || '—'}
              </td>
              <td class="py-3.5 px-4 text-[#8E8B96]">
                {transactionItem.accountName}
              </td>
              <td class="py-3.5 px-4 text-[#8E8B96] text-xs">
                {formatDateStandard(transactionItem.transactionDate)}
              </td>
              <td class="py-3.5 px-4 text-right font-semibold {config.colorClass}">
                <span class="money">{config.sign}{formatRupiah(transactionItem.amount)}</span>
              </td>
              <td class="py-3.5 px-4 text-center">
                {#if ondelete}
                  <form method="POST" action="?/delete" class="inline">
                    <input type="hidden" name="transactionId" value={transactionItem.id} />
                    <button
                      type="submit"
                      class="p-1.5 rounded-lg text-[#5E5B66] hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100"
                      title="Hapus Transaksi"
                    >
                      <Icon name="delete_outline" size={18} />
                    </button>
                  </form>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <!-- Mobile View (< 768px): Card List View -->
    <div class="md:hidden space-y-2.5">
      {#each transactions as transactionItem (transactionItem.id)}
        {@const config = typeConfigMap[transactionItem.type]}
        <div class="p-3.5 rounded-2xl bg-[#15151A] border border-white/[0.07] flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-none bg-white/5 text-[#8E8B96]">
              <Icon name={transactionItem.type === 'INCOME' ? 'arrow_downward' : transactionItem.type === 'EXPENSE' ? 'arrow_upward' : 'swap_horiz'} size={20} />
            </div>
            <div class="min-w-0">
              <div class="font-medium text-sm text-[#F2F0EA] truncate">{transactionItem.description}</div>
              <div class="text-xs text-[#8E8B96] mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span>{transactionItem.categoryName || transactionItem.accountName}</span>
                <span>•</span>
                <span>{formatDateStandard(transactionItem.transactionDate)}</span>
              </div>
            </div>
          </div>
          <div class="text-right flex-none">
            <div class="font-semibold text-sm {config.colorClass}">
              <span class="money">{config.sign}{formatRupiah(transactionItem.amount)}</span>
            </div>
            <div class="mt-1 flex justify-end">
              <Badge variant={config.badge} text={config.label} />
            </div>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
