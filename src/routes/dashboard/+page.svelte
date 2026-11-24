<script lang="ts">
	import { goto } from '$app/navigation';
	import { MetricCard, Card, Button, Icon, Badge, Input } from '#lib/components/atoms';
	import { BudgetAllocationGrid, TransactionTable } from '#lib/components/organisms';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let selectedPeriodKey = $state('');

	$effect(() => {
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
			transactionDate: transactionItem.transactionDate.toISOString(),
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
				className="w-36 py-2 text-xs"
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
			deltaText="{metrics.activeDebtsCount} Pinjaman Aktif"
			deltaType={metrics.totalRemainingDebt > 0 ? 'negative' : 'neutral'}
			iconColorStyle="red"
		/>
	</div>

	<!-- Hero Grid: Recent Cashflow & Allocation Overview -->
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
		<!-- Recent Transactions Section (2 Cols) -->
		<div class="space-y-3 lg:col-span-2">
			<div class="flex items-center justify-between">
				<h2 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
					<Icon name="receipt_long" size={20} className="text-[#C9A96A]" />
					<span>Transaksi Terbaru</span>
				</h2>
				<a
					href="/transactions"
					class="flex items-center gap-1 text-xs font-medium text-[#DFC18A] hover:underline"
				>
					<span>Lihat Semua ({formattedTransactions.length})</span>
					<Icon name="arrow_forward" size={14} />
				</a>
			</div>

			<Card className="p-4 sm:p-5">
				<TransactionTable transactions={formattedTransactions} />
			</Card>
		</div>

		<!-- Right Side: Budget Allocation Progress (1 Col) -->
		<div class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
					<Icon name="pie_chart" size={20} className="text-[#C9A96A]" />
					<span>Alokasi Pos Anggaran</span>
				</h2>
				<a
					href="/budgets"
					class="flex items-center gap-1 text-xs font-medium text-[#DFC18A] hover:underline"
				>
					<span>Kelola</span>
					<Icon name="arrow_forward" size={14} />
				</a>
			</div>

			<Card className="p-4 sm:p-5">
				<BudgetAllocationGrid
					allocations={formattedAllocations.slice(0, 4)}
					autoSweepTargetAccountName={data.dashboardMetrics.autoSweepTargetAccountName}
				/>
			</Card>
		</div>
	</div>
</div>
