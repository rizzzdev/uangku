<script lang="ts">
	import { SvelteDate } from 'svelte/reactivity';
	import { Badge, Button, Card, Icon } from '../atoms';
	import type { DebtCardItem } from './organisms.types';

	interface DebtCardGridProperties {
		debtRecords: DebtCardItem[];
		onopenpayment?: (debtRecord: DebtCardItem) => void;
		oneditdebt?: (debtRecord: DebtCardItem) => void;
		ondeletedebt?: (debtRecord: DebtCardItem) => void;
	}

	const { debtRecords, onopenpayment, oneditdebt, ondeletedebt }: DebtCardGridProperties = $props();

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

	function isOverdue(debtItem: DebtCardItem): boolean {
		if (debtItem.status === 'PAID' || !debtItem.dueDate) return false;
		const due = new SvelteDate(debtItem.dueDate);
		const today = new SvelteDate();
		today.setHours(0, 0, 0, 0);
		return due < today;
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

<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
	{#each debtRecords as debtItem (debtItem.id)}
		{@const isReceivable = debtItem.type === 'RECEIVABLE'}
		{@const overdue = isOverdue(debtItem)}
		{@const percentagePaid =
			debtItem.principalAmount > 0
				? Math.min(
						100,
						Math.round(
							((debtItem.principalAmount - debtItem.remainingAmount) / debtItem.principalAmount) *
								100
						)
					)
				: 0}

		<Card isHoverable={true} className="p-5 flex flex-col justify-between">
			<div>
				<div class="mb-3 flex items-start justify-between gap-3">
					<div>
						<div class="flex flex-wrap items-center gap-2">
							<h4 class="text-base font-semibold text-[#F2F0EA]">{debtItem.creditorName}</h4>
							<span
								class="rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase {isReceivable
									? 'bg-sky-500/15 text-sky-400'
									: 'bg-rose-500/15 text-rose-400'}"
							>
								{isReceivable ? 'Piutang' : 'Utang'}
							</span>
						</div>
						<div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#8E8B96]">
							<Icon
								name="event"
								size={14}
								className={overdue ? 'text-amber-400' : 'text-[#5E5B66]'}
							/>
							<span class={overdue ? 'font-medium text-amber-400' : ''}>
								Jatuh Tempo: {formatDate(debtItem.dueDate)}
							</span>
							{#if overdue}
								<span
									class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400"
								>
									Lewat Tempo
								</span>
							{/if}
						</div>
					</div>
					<Badge
						variant={statusVariantMap[debtItem.status]}
						text={statusLabelMap[debtItem.status]}
					/>
				</div>

				<div class="my-4">
					<div class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
						{isReceivable ? 'Sisa Piutang' : 'Sisa Utang'}
					</div>
					<div
						class="money mt-1 font-display text-2xl font-semibold {debtItem.status === 'PAID'
							? 'text-emerald-400'
							: isReceivable
								? 'text-sky-400'
								: 'text-red-400'}"
					>
						{formatRupiah(debtItem.remainingAmount)}
					</div>
					<div class="mt-1 text-xs text-[#5E5B66]">
						Pokok: <span class="money">{formatRupiah(debtItem.principalAmount)}</span> • {isReceivable
							? 'Sudah tertagih'
							: 'Sudah terbayar'}: {percentagePaid}%
					</div>

					<!-- Progress -->
					<div class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
						<div
							class="h-full rounded-full transition-all duration-300 {isReceivable
								? 'bg-sky-400'
								: 'bg-emerald-400'}"
							style="width: {percentagePaid}%;"
						></div>
					</div>
				</div>

				{#if debtItem.notes}
					<div
						class="rounded-xl border border-white/5 bg-white/[0.02] p-2.5 text-xs text-[#8E8B96] italic"
					>
						"{debtItem.notes}"
					</div>
				{/if}
			</div>

			<div
				class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4"
			>
				<span class="text-xs text-[#5E5B66]">ID: {debtItem.id.slice(0, 8)}</span>
				<div class="flex items-center gap-2">
					{#if oneditdebt}
						<Button
							variant="secondary"
							onclick={() => oneditdebt(debtItem)}
							className="text-xs py-1.5 px-3 gap-1.5 font-medium border-white/10 hover:border-white/20 text-[#8E8B96] hover:text-[#F2F0EA]"
							title={isReceivable ? 'Ubah Catatan Piutang' : 'Ubah Catatan Utang'}
						>
							<Icon name="edit" size={14} />
							<span>Ubah</span>
						</Button>
					{/if}
					{#if ondeletedebt}
						<Button
							variant="danger"
							onclick={() => ondeletedebt(debtItem)}
							className="text-xs py-1.5 px-3 gap-1.5 font-medium"
							title={isReceivable ? 'Hapus Catatan Piutang' : 'Hapus Catatan Utang'}
						>
							<Icon name="delete_outline" size={14} />
							<span>Hapus</span>
						</Button>
					{/if}
					{#if debtItem.status !== 'PAID' && onopenpayment}
						<Button
							variant="primary"
							onclick={() => onopenpayment(debtItem)}
							className="text-xs py-1.5 px-3.5 gap-1.5 font-semibold"
							title={isReceivable ? 'Terima Pembayaran Piutang' : 'Bayar Cicilan Utang'}
						>
							<Icon name={isReceivable ? 'call_received' : 'payments'} size={14} />
							<span>{isReceivable ? 'Terima Bayar' : 'Bayar Cicilan'}</span>
						</Button>
					{/if}
				</div>
			</div>
		</Card>
	{/each}
</div>
