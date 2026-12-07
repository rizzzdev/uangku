<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge, Card, Icon } from '../atoms';
	import type {
		AnalyticsTypeBreakdownItem,
		TransactionTypeEnum
	} from '#lib/modules/financial/types';
	import { formatRupiahFull } from '../charts/chartSetup';

	interface AnalyticsTransactionTypesGridProps {
		periodKey: string;
		typeBreakdown: AnalyticsTypeBreakdownItem[];
	}

	const { periodKey, typeBreakdown }: AnalyticsTransactionTypesGridProps = $props();

	const typeMetaMap: Record<
		TransactionTypeEnum,
		{
			label: string;
			badge:
				| 'income'
				| 'expense'
				| 'transfer'
				| 'debt_payment'
				| 'receivable_disbursement'
				| 'receivable_payment';
			roleNote: string;
			textColor: string;
			invertDeltaColor: boolean;
		}
	> = {
		INCOME: {
			label: 'Pemasukan',
			badge: 'income',
			roleNote: 'Arus kas masuk operasional',
			textColor: 'text-emerald-400',
			invertDeltaColor: false
		},
		EXPENSE: {
			label: 'Pengeluaran',
			badge: 'expense',
			roleNote: 'Belanja & biaya operasional',
			textColor: 'text-red-400',
			invertDeltaColor: true
		},
		TRANSFER: {
			label: 'Transfer Rekening',
			badge: 'transfer',
			roleNote: 'Mobilitas internal (net-zero)',
			textColor: 'text-[#DFC18A]',
			invertDeltaColor: false
		},
		DEBT_PAYMENT: {
			label: 'Cicilan Utang',
			badge: 'debt_payment',
			roleNote: 'Mengurangi saldo & kewajiban',
			textColor: 'text-amber-400',
			invertDeltaColor: true
		},
		RECEIVABLE_DISBURSEMENT: {
			label: 'Beri Piutang',
			badge: 'receivable_disbursement',
			roleNote: 'Kas keluar membentuk piutang',
			textColor: 'text-sky-400',
			invertDeltaColor: true
		},
		RECEIVABLE_PAYMENT: {
			label: 'Terima Piutang',
			badge: 'receivable_payment',
			roleNote: 'Kas masuk pelunasan piutang',
			textColor: 'text-teal-400',
			invertDeltaColor: false
		}
	};

	function getDeltaClass(deltaPercent: number | null, invertColor: boolean): string {
		if (deltaPercent === null || deltaPercent === 0) return 'text-[#8E8B96] bg-white/5';
		const isPositive = invertColor ? deltaPercent < 0 : deltaPercent > 0;
		return isPositive ? 'text-emerald-400 bg-emerald-500/10' : 'text-red-400 bg-red-500/10';
	}
</script>

<Card className="p-5">
	<div class="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
		<div>
			<h3 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
				<Icon name="hub" size={18} className="text-[#C9A96A]" />
				<span>Cakupan Seluruh Tipe Transaksi</span>
			</h3>
			<p class="mt-0.5 text-xs text-[#8E8B96]">
				Rincian 6 jenis transaksi periode <span class="font-semibold text-[#DFC18A]">
					{periodKey}
				</span>. Klik kartu untuk melihat daftar transaksi.
			</p>
		</div>
	</div>

	<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
		{#each typeBreakdown as item (item.type)}
			{@const meta = typeMetaMap[item.type]}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={`${resolve('/transactions')}?month=${periodKey}&type=${item.type}`}
				class="group flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 transition-all hover:border-[#C9A96A]/40 hover:bg-white/[0.04]"
			>
				<div class="flex items-start justify-between gap-2">
					<Badge variant={meta.badge} text={meta.label} />
					<span class="text-[11px] font-medium text-[#8E8B96]">
						{item.count} transaksi
					</span>
				</div>

				<div class="mt-3">
					<div class="money font-display text-lg font-semibold {meta.textColor}">
						{formatRupiahFull(item.totalAmount)}
					</div>
					<div class="mt-1 flex items-center justify-between gap-2 text-[11px]">
						<span class="text-[#5E5B66]">{meta.roleNote}</span>
						{#if item.deltaPercent !== null}
							<span
								class="inline-flex items-center rounded-full px-2 py-0.5 font-semibold {getDeltaClass(
									item.deltaPercent,
									meta.invertDeltaColor
								)}"
							>
								{item.deltaPercent > 0 ? '+' : ''}{item.deltaPercent}%
							</span>
						{:else if item.totalAmount > 0}
							<span class="rounded-full bg-[#C9A96A]/15 px-2 py-0.5 font-semibold text-[#DFC18A]">
								Baru
							</span>
						{:else}
							<span class="text-[#5E5B66]">—</span>
						{/if}
					</div>
				</div>

				<div class="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/5">
					<div
						class="h-full rounded-full bg-[#C9A96A]/70 transition-all duration-500"
						style="width: {Math.min(
							100,
							Math.max(item.totalAmount > 0 ? 4 : 0, item.shareOfTotalVolume)
						)}%;"
					></div>
				</div>
			</a>
		{/each}
	</div>
</Card>
