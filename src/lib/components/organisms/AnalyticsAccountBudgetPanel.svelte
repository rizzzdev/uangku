<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge, Card, Icon } from '../atoms';
	import type {
		AnalyticsAccountFlowItem,
		AnalyticsCategoryBreakdownItem,
		AnalyticsTopDescriptionItem,
		AnalyticsTransferRouteItem,
		TransactionEntity
	} from '#lib/modules/financial/types';
	import { formatRupiahFull } from '../charts/chartSetup';

	interface AnalyticsAccountBudgetPanelProps {
		periodKey: string;
		accountFlows: AnalyticsAccountFlowItem[];
		transferRoutes: AnalyticsTransferRouteItem[];
		expenseCategories: AnalyticsCategoryBreakdownItem[];
		topExpenses: TransactionEntity[];
		topDescriptions: AnalyticsTopDescriptionItem[];
	}

	const {
		periodKey,
		accountFlows,
		transferRoutes,
		expenseCategories,
		topExpenses,
		topDescriptions
	}: AnalyticsAccountBudgetPanelProps = $props();

	const budgetedCategories = $derived(
		expenseCategories.filter((c) => c.allocatedAmount !== null && c.allocatedAmount > 0)
	);

	function formatShortDate(dateInput: Date | string): string {
		const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
		return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
	}

	function getAccountTypeLabel(type: string): string {
		if (type === 'SAVINGS') return 'Tabungan';
		if (type === 'CASH') return 'Tunai';
		return 'Operasional';
	}
</script>

<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
	<!-- 1. Arus Kas per Rekening & Bunga Tabungan -->
	<Card className="p-5">
		<div class="mb-4 flex items-center justify-between">
			<h3 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
				<Icon name="account_balance_wallet" size={18} className="text-[#C9A96A]" />
				<span>Arus Kas per Rekening</span>
			</h3>
			<span class="text-xs text-[#8E8B96]">{accountFlows.length} Rekening</span>
		</div>

		{#if accountFlows.length === 0}
			<div class="py-8 text-center text-xs text-[#5E5B66]">Tidak ada data rekening.</div>
		{:else}
			<div class="space-y-3">
				{#each accountFlows as acc (acc.accountId)}
					{@const totalIn = acc.incomeInflow + acc.transferIn + acc.receivablePaymentIn}
					{@const totalOut =
						acc.expenseOutflow +
						acc.transferOut +
						acc.debtPaymentOut +
						acc.receivableDisbursementOut}
					<div class="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5">
						<div class="flex items-center justify-between gap-2">
							<div class="min-w-0">
								<div class="flex items-center gap-2">
									<span class="truncate text-sm font-semibold text-[#F2F0EA]">
										{acc.accountName}
									</span>
									<span
										class="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-[#8E8B96]"
									>
										{getAccountTypeLabel(acc.accountType)}
									</span>
								</div>
								<div class="mt-0.5 text-[11px] text-[#8E8B96]">
									Saldo saat ini: <span class="money font-semibold text-[#F2F0EA]">
										{formatRupiahFull(acc.currentBalance)}
									</span>
								</div>
							</div>

							<div class="text-right">
								<div
									class="money text-sm font-semibold {acc.netFlowInPeriod >= 0
										? 'text-emerald-400'
										: 'text-red-400'}"
								>
									{acc.netFlowInPeriod >= 0 ? '+' : ''}{formatRupiahFull(acc.netFlowInPeriod)}
								</div>
								<div class="text-[10px] text-[#5E5B66]">Net periode {periodKey}</div>
							</div>
						</div>

						<div
							class="mt-2.5 grid grid-cols-2 gap-2 border-t border-white/[0.05] pt-2 text-[11px]"
						>
							<div class="text-[#8E8B96]">
								Masuk: <span class="money font-medium text-emerald-400">
									+{formatRupiahFull(totalIn)}
								</span>
							</div>
							<div class="text-right text-[#8E8B96]">
								Keluar: <span class="money font-medium text-red-400">
									−{formatRupiahFull(totalOut)}
								</span>
							</div>
						</div>

						{#if acc.savingsInterestEarned > 0}
							<div
								class="mt-2 flex items-center justify-between rounded-lg bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300"
							>
								<span class="flex items-center gap-1">
									<Icon name="savings" size={13} />
									Akrual Bunga Tabungan ({periodKey})
								</span>
								<span class="money font-semibold">
									+{formatRupiahFull(Math.round(acc.savingsInterestEarned))}
								</span>
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{/if}

		<!-- Rute Transfer Internal -->
		{#if transferRoutes.length > 0}
			<div class="mt-5 border-t border-white/[0.07] pt-4">
				<h4 class="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[#DFC18A]">
					<Icon name="swap_horiz" size={15} />
					<span>Rute Transfer Antar Rekening</span>
				</h4>
				<div class="space-y-2">
					{#each transferRoutes as route (`${route.fromAccountName}-${route.toAccountName}`)}
						<div
							class="flex items-center justify-between rounded-xl bg-white/[0.02] px-3 py-2 text-xs"
						>
							<div class="flex min-w-0 items-center gap-1.5 text-[#F2F0EA]">
								<span class="truncate">{route.fromAccountName}</span>
								<Icon name="arrow_forward" size={13} className="shrink-0 text-[#C9A96A]" />
								<span class="truncate">{route.toAccountName}</span>
								<span class="text-[10px] text-[#5E5B66]">({route.count}x)</span>
							</div>
							<span class="money shrink-0 font-semibold text-[#DFC18A]">
								{formatRupiahFull(route.totalAmount)}
							</span>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	</Card>

	<!-- 2. Realisasi Anggaran & Top Pengeluaran -->
	<div class="space-y-6">
		<!-- Realisasi vs Alokasi Budget -->
		<Card className="p-5">
			<div class="mb-4 flex items-center justify-between">
				<h3 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
					<Icon name="pie_chart" size={18} className="text-[#C9A96A]" />
					<span>Realisasi vs Anggaran ({periodKey})</span>
				</h3>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={`${resolve('/budgets')}?period=${periodKey}`} class="text-xs text-[#DFC18A] hover:underline">
					Kelola Budget
				</a>
			</div>

			{#if budgetedCategories.length === 0}
				<div class="py-6 text-center text-xs text-[#5E5B66]">
					Belum ada alokasi anggaran yang ditetapkan untuk periode {periodKey}.
				</div>
			{:else}
				<div class="space-y-3">
					{#each budgetedCategories as item (item.name)}
						{@const alloc = item.allocatedAmount || 0}
						{@const pct = alloc > 0 ? Math.round((item.amount / alloc) * 100) : 0}
						{@const isOver = pct > 100}
						{@const isWarn = pct >= 80 && pct <= 100}
						<div class="space-y-1.5">
							<div class="flex items-center justify-between text-xs">
								<div class="flex items-center gap-2 font-medium text-[#F2F0EA]">
									<Icon name={item.iconName} size={15} className="text-[#C9A96A]" />
									<span>{item.name}</span>
								</div>
								<div class="text-right">
									<span class="money font-semibold {isOver ? 'text-red-400' : 'text-[#F2F0EA]'}">
										{formatRupiahFull(item.amount)}
									</span>
									<span class="money text-[#5E5B66]"> / {formatRupiahFull(alloc)}</span>
									<span
										class="ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold {isOver
											? 'bg-red-500/15 text-red-400'
											: isWarn
												? 'bg-amber-500/15 text-amber-400'
												: 'bg-emerald-500/15 text-emerald-400'}"
									>
										{pct}%
									</span>
								</div>
							</div>
							<div class="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
								<div
									class="h-full rounded-full transition-all duration-500 {isOver
										? 'bg-red-400'
										: isWarn
											? 'bg-amber-400'
											: 'bg-emerald-400'}"
									style="width: {Math.min(100, pct)}%;"
								></div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</Card>

		<!-- Top 5 Pengeluaran Terbesar & Aktivitas Berulang -->
		<Card className="p-5">
			<div class="mb-4 flex items-center justify-between">
				<h3 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
					<Icon name="local_fire_department" size={18} className="text-[#C9A96A]" />
					<span>5 Pengeluaran Terbesar</span>
				</h3>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={`${resolve('/transactions')}?month=${periodKey}&type=EXPENSE`}
					class="text-xs text-[#DFC18A] hover:underline"
				>
					Semua Pengeluaran
				</a>
			</div>

			{#if topExpenses.length === 0}
				<div class="py-6 text-center text-xs text-[#5E5B66]">
					Belum ada transaksi pengeluaran pada periode ini.
				</div>
			{:else}
				<div class="divide-y divide-white/[0.04]">
					{#each topExpenses as tx (tx.id)}
						<div class="flex items-center justify-between gap-3 py-2.5 text-xs">
							<div class="min-w-0">
								<div class="truncate font-medium text-[#F2F0EA]">{tx.description}</div>
								<div class="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#8E8B96]">
									<span>{tx.category?.name || 'Tanpa Kategori'}</span>
									<span>•</span>
									<span>{tx.account?.name || 'Rekening'}</span>
									<span>•</span>
									<span>{formatShortDate(tx.transactionDate)}</span>
								</div>
							</div>
							<span class="money shrink-0 font-semibold text-red-400">
								−{formatRupiahFull(tx.amount)}
							</span>
						</div>
					{/each}
				</div>
			{/if}

			{#if topDescriptions.length > 0}
				<div class="mt-4 border-t border-white/[0.07] pt-4">
					<h4 class="mb-2 text-xs font-semibold text-[#8E8B96] uppercase">
						Aktivitas / Deskripsi Teratas
					</h4>
					<div class="flex flex-wrap gap-2">
						{#each topDescriptions.slice(0, 6) as desc (`${desc.primaryType}-${desc.description}`)}
							<div
								class="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-2.5 py-1.5 text-[11px]"
							>
								<Badge
									variant={desc.primaryType === 'INCOME'
										? 'income'
										: desc.primaryType === 'EXPENSE'
											? 'expense'
											: desc.primaryType === 'TRANSFER'
												? 'transfer'
												: desc.primaryType === 'DEBT_PAYMENT'
													? 'debt_payment'
													: desc.primaryType === 'RECEIVABLE_DISBURSEMENT'
														? 'receivable_disbursement'
														: 'receivable_payment'}
									text={`${desc.count}×`}
									className="px-1.5 py-0.5 text-[10px]"
								/>
								<span class="max-w-[140px] truncate text-[#F2F0EA]">{desc.description}</span>
								<span class="money font-semibold text-[#DFC18A]">
									{formatRupiahFull(desc.totalAmount)}
								</span>
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</Card>
	</div>
</div>
