<script lang="ts">
  import { Badge, Button, Card, Icon } from '../atoms';
  import type { DebtCardItem } from './organisms.types';

  interface DebtCardGridProperties {
    debtRecords: DebtCardItem[];
    onopenpayment?: (debtRecord: DebtCardItem) => void;
  }

  const {
    debtRecords,
    onopenpayment
  }: DebtCardGridProperties = $props();

  function formatRupiah(numericAmount: number): string {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(numericAmount);
  }

  function formatDate(isoDateString: string | null): string {
    if (!isoDateString) return 'Tidak ada tempo';
    const parsedDate = new Date(isoDateString);
    return parsedDate.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  const statusVariantMap = {
    UNPAID: 'debt_unpaid' as const,
    PARTIAL: 'debt_partial' as const,
    PAID: 'debt_paid' as const
  };

  const statusLabelMap = {
    UNPAID: 'Belum Lunas',
    PARTIAL: 'Dicicil',
    PAID: 'Lunas'
  };
</script>

<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
  {#each debtRecords as debtItem (debtItem.id)}
    {@const percentagePaid = debtItem.principalAmount > 0
      ? Math.min(100, Math.round(((debtItem.principalAmount - debtItem.remainingAmount) / debtItem.principalAmount) * 100))
      : 0}

    <Card isHoverable={true} className="p-5 flex flex-col justify-between">
      <div>
        <div class="flex items-start justify-between gap-3 mb-3">
          <div>
            <h4 class="font-semibold text-base text-[#F2F0EA]">{debtItem.creditorName}</h4>
            <div class="text-xs text-[#8E8B96] mt-0.5 flex items-center gap-1.5">
              <Icon name="event" size={14} className="text-[#5E5B66]" />
              <span>Jatuh Tempo: {formatDate(debtItem.dueDate)}</span>
            </div>
          </div>
          <Badge
            variant={statusVariantMap[debtItem.status]}
            text={statusLabelMap[debtItem.status]}
          />
        </div>

        <div class="my-4">
          <div class="text-xs text-[#8E8B96] uppercase tracking-wider font-semibold">Sisa Utang</div>
          <div class="text-2xl font-semibold font-display text-red-400 mt-1 money">
            {formatRupiah(debtItem.remainingAmount)}
          </div>
          <div class="text-xs text-[#5E5B66] mt-1">
            Pokok: <span class="money">{formatRupiah(debtItem.principalAmount)}</span> • Sudah terbayar: {percentagePaid}%
          </div>

          <!-- Progress -->
          <div class="w-full h-1.5 rounded-full bg-white/5 overflow-hidden mt-3">
            <div
              class="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style="width: {percentagePaid}%;"
            ></div>
          </div>
        </div>

        {#if debtItem.notes}
          <div class="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-xs text-[#8E8B96] italic">
            "{debtItem.notes}"
          </div>
        {/if}
      </div>

      <div class="pt-4 border-t border-white/[0.07] mt-4 flex items-center justify-between">
        <span class="text-xs text-[#5E5B66]">ID: {debtItem.id.slice(0, 8)}</span>
        {#if debtItem.status !== 'PAID' && onopenpayment}
          <Button
            variant="secondary"
            onclick={() => onopenpayment(debtItem)}
            className="text-xs py-1.5 px-3 bg-[#C9A96A]/10 border-[#C9A96A]/30 text-[#DFC18A] hover:bg-[#C9A96A] hover:text-[#14110A]"
          >
            <Icon name="payments" size={15} />
            <span>Bayar Cicilan</span>
          </Button>
        {/if}
      </div>
    </Card>
  {/each}
</div>
