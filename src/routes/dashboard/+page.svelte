<script lang="ts">
	import { goto } from '$app/navigation';
	import { MetricCard, Card, Button, Icon, Badge, Input } from '#lib/components/atoms';
	import { ModalDialog } from '#lib/components/molecules';
	import { BudgetAllocationGrid, TransactionTable } from '#lib/components/organisms';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let selectedPeriodKey = $state('');

	// Receipt preview modal state
	let isReceiptModalOpen = $state(false);
	let selectedReceiptUrl = $state<string | null>(null);
	let selectedReceiptDescription = $state('');

	function handleViewReceipt(receiptUrl: string, transactionDescription: string): void {
		selectedReceiptUrl = receiptUrl;
		selectedReceiptDescription = transactionDescription;
		isReceiptModalOpen = true;
	}

	function handleCloseReceiptModal(): void {
		isReceiptModalOpen = false;
		selectedReceiptUrl = null;
		selectedReceiptDescription = '';
	}

	$effect.pre(() => {
		selectedPeriodKey = data.currentPeriodKey;
	});

	function handlePeriodChange(): void {
		if (selectedPeriodKey) {
			goto(`/dashboard?period=${selectedPeriodKey}`);
		}
	}

	function formatRupiah(numericAmount: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}).format(numericAmount);
	}

	const metrics = $derived(data.dashboardMetrics);

	const savingsDeltaText = $derived.by(() => {
		if (metrics.savingsAccountsCount === 0 || metrics.totalSavings <= 0) {
			return 'Belum Ada Tabungan';
		}
		if (metrics.savingsWeightedInterestRate <= 0) {
			return `${metrics.savingsAccountsCount} Tabungan (0% p.a.)`;
		}
		if (metrics.savingsAccountsCount === 1) {
			return `Bunga ${metrics.savingsWeightedInterestRate.toFixed(1)}% p.a.`;
		}
		return `Bunga rata-rata ~${metrics.savingsWeightedInterestRate.toFixed(1)}% p.a.`;
	});

	const formattedTransactions = $derived(
		metrics.recentTransactions.map((transactionItem) => ({
			id: transactionItem.id,
			type: transactionItem.type,
			amount: transactionItem.amount,
			transactionDate: new Date(transactionItem.transactionDate).toISOString(),
			description: transactionItem.description,
			accountName: transactionItem.account?.name || 'Rekening',
			categoryName: transactionItem.category?.name,
			receiptPath: transactionItem.receiptPath
		}))
	);

	const formattedAllocations = $derived(
		metrics.budgetAllocations.map((allocationItem) => ({
			id: allocationItem.id,
			categoryId: allocationItem.categoryId,
			categoryName: allocationItem.category?.name || 'Kategori',
			categoryType: allocationItem.category?.categoryType || 'MANDATORY',
			iconName: allocationItem.category?.iconName || 'category',
			colorHex: allocationItem.category?.colorHex || '#C9A96A',
			allocatedAmount: allocationItem.allocatedAmount,
			spentAmount: allocationItem.spentAmount || 0
		}))
	);
</script>

<div class="space-y-6">
	<!-- Greeting Header -->
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-2 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Ringkasan Keuangan
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Periode: <span class="font-semibold text-[#DFC18A]">{data.currentPeriodKey}</span> • Pantau arus
				kas dan alokasi anggaran Anda secara real-time.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2.5">
			<Input
				id="dashboard-period"
				type="month"
				bind:value={selectedPeriodKey}
				oninput={handlePeriodChange}
				onchange={handlePeriodChange}
				className="w-36 text-xs"
			/>
		</div>
	</div>

	<!-- 4 Primary Metric Cards -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
		<MetricCard
			title="Total Kekayaan Bersih"
			amount={formatRupiah(metrics.netWorth)}
			icon="workspace_premium"
			deltaText="Surplus Rp {metrics.monthlySurplus.toLocaleString('id-ID')}"
			deltaType={metrics.monthlySurplus >= 0 ? 'positive' : 'negative'}
			iconColorStyle="gold"
		/>

		<MetricCard
			title="Rekening Utama"
			amount={formatRupiah(metrics.mainAccountBalance)}
			icon="account_balance_wallet"
			deltaText="Pemasukan {formatRupiah(metrics.monthlyIncome)}"
			deltaType="positive"
			iconColorStyle="plain"
		/>

		<MetricCard
			title="Total Tabungan & Darurat"
			amount={formatRupiah(metrics.totalSavings)}
			icon="savings"
			deltaText={savingsDeltaText}
			deltaType={metrics.totalSavings > 0 ? 'positive' : 'neutral'}
			iconColorStyle="green"
		/>

		<MetricCard
			title="Sisa Utang Berjalan"
			amount={formatRupiah(metrics.totalRemainingDebt)}
			icon="pending_actions"
			deltaText={metrics.activeReceivablesCount > 0 || metrics.totalRemainingReceivable > 0
				? `${metrics.activeDebtsCount} Utang • Piutang ${formatRupiah(metrics.totalRemainingReceivable)}`
				: `${metrics.activeDebtsCount} Pinjaman Aktif`}
			deltaType={metrics.totalRemainingDebt > 0 ? 'negative' : 'neutral'}
			iconColorStyle="red"
		/>
	</div>

	<!-- Safe-to-Spend & Emergency Fund Runway Strip -->
	<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
		<Card className="p-4 flex items-center justify-between gap-4 border-[#C9A96A]/25 bg-gradient-to-r from-[#15151A] to-[#1A1812]">
			<div class="space-y-1">
				<div class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#DFC18A]">
					<Icon name="shield_with_heart" size={15} />
					<span>Safe-to-Spend (Aman Dibelanjakan)</span>
				</div>
				<div class="money font-display text-xl font-bold text-[#F2F0EA]">
					{formatRupiah(metrics.safeToSpend ?? 0)}
				</div>
				<p class="text-[11px] text-[#8E8B96]">
					Setelah menyisihkan pos wajib ({formatRupiah(metrics.remainingMandatoryBudget ?? 0)}) &amp; utang jatuh tempo ({formatRupiah(metrics.upcomingDebtDue ?? 0)}).
				</p>
			</div>
			<a
				href="/budgets"
				class="shrink-0 rounded-xl border border-[#C9A96A]/30 bg-[#C9A96A]/10 px-3 py-1.5 text-xs font-semibold text-[#DFC18A] hover:bg-[#C9A96A]/20"
			>
				Atur Pos
			</a>
		</Card>

		<Card className="p-4 flex items-center justify-between gap-4">
			<div class="space-y-1">
				<div class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
					<Icon name="health_and_safety" size={15} />
					<span>Runway Dana Darurat</span>
				</div>
				<div class="font-display text-xl font-bold text-[#F2F0EA]">
					{(metrics.emergencyRunwayMonths ?? 0).toFixed(1)} Bulan
				</div>
				<p class="text-[11px] text-[#8E8B96]">
					Ketahanan tabungan terhadap pengeluaran wajib bulanan (ideal: 6–12 bulan).
				</p>
			</div>
			<a
				href="/goals"
				class="shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
			>
				Target &amp; Kantong
			</a>
		</Card>
	</div>

	<!-- 1-Column Stack: Transaksi Terbaru di Atas, Alokasi Pos Anggaran di Bawah -->
	<div class="flex flex-col gap-6">
		<!-- 1. Transaksi Terbaru (Full Width) -->
		<div class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
					<Icon name="receipt_long" size={20} className="text-[#C9A96A]" />
					<span>Transaksi Terbaru ({data.currentPeriodKey})</span>
				</h2>
				<a
					href="/transactions?month={data.currentPeriodKey}"
					class="flex items-center gap-1 text-xs font-medium text-[#DFC18A] hover:underline"
				>
					<span>Lihat Semua ({formattedTransactions.length})</span>
					<Icon name="arrow_forward" size={14} />
				</a>
			</div>

			<Card className="p-4 sm:p-5">
				<TransactionTable transactions={formattedTransactions} onviewreceipt={handleViewReceipt} />
			</Card>
		</div>

		<!-- 2. Alokasi Pos Anggaran (Full Width, Di Bawah Transaksi) -->
		<div class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
					<Icon name="pie_chart" size={20} className="text-[#C9A96A]" />
					<span>Alokasi Pos Anggaran Bulan {data.currentPeriodKey}</span>
				</h2>
				<a
					href="/budgets?period={data.currentPeriodKey}"
					class="flex items-center gap-1 text-xs font-medium text-[#DFC18A] hover:underline"
				>
					<span>Kelola Anggaran</span>
					<Icon name="arrow_forward" size={14} />
				</a>
			</div>

			<Card className="p-4 sm:p-5">
				{#if formattedAllocations.length === 0}
					<div class="flex flex-col items-center justify-center py-8 text-center">
						<div
							class="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[#8E8B96]"
						>
							<Icon name="pie_chart" size={22} />
						</div>
						<h3 class="mt-3 text-sm font-semibold text-[#F2F0EA]">
							Belum Ada Alokasi Anggaran Periode {data.currentPeriodKey}
						</h3>
						<p class="mt-1 max-w-sm text-xs text-[#8E8B96]">
							Atur kuota belanja untuk mengontrol pengeluaran Anda di bulan ini.
						</p>
						<a
							href="/budgets?period={data.currentPeriodKey}"
							class="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#C9A96A] px-4 py-2 text-xs font-medium text-[#111114] transition-all hover:bg-[#DFC18A]"
						>
							<Icon name="add" size={15} />
							<span>Atur Anggaran Sekarang</span>
						</a>
					</div>
				{:else}
					<BudgetAllocationGrid
						allocations={formattedAllocations}
						autoSweepTargetAccountName={data.dashboardMetrics.autoSweepTargetAccountName}
					/>
				{/if}
			</Card>
		</div>
	</div>

	<!-- Receipt Image Preview Modal -->
	<ModalDialog
		isOpen={isReceiptModalOpen}
		title="Bukti Struk Transaksi"
		onclose={handleCloseReceiptModal}
		maxWidthClass="max-w-xl"
	>
		<div class="space-y-4 p-4 sm:p-6">
			<div class="flex items-center justify-between">
				<span class="text-xs font-medium text-[#8E8B96]">{selectedReceiptDescription}</span>
				{#if selectedReceiptUrl}
					<a
						href={selectedReceiptUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex items-center gap-1.5 text-xs text-[#DFC18A] hover:underline"
					>
						<Icon name="open_in_new" size={14} />
						<span>Buka Gambar Penuh</span>
					</a>
				{/if}
			</div>

			{#if selectedReceiptUrl}
				<div
					class="flex max-h-[65vh] items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black/40 p-2"
				>
					<img
						src={selectedReceiptUrl}
						alt="Bukti Struk Transaksi"
						class="max-h-[60vh] w-auto max-w-full rounded-lg object-contain shadow-lg"
					/>
				</div>
			{/if}
		</div>
	</ModalDialog>
</div>
