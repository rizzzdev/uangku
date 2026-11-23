<script lang="ts">
  import { MetricCard, Card, Button, Icon, Badge } from '#lib/components/atoms';
  import { BudgetAllocationGrid, TransactionTable } from '#lib/components/organisms';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  function formatRupiah(numericAmount: number): string {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(numericAmount);
  }

  const metrics = $derived(data.dashboardMetrics);
  const formattedTransactions = $derived(
    metrics.recentTransactions.map((tx) => ({
      id: tx.id,
      type: tx.type,
      amount: tx.amount,
      transactionDate: tx.transactionDate.toISOString(),
      description: tx.description,
      accountName: tx.account?.name || 'Rekening',
      categoryName: tx.category?.name,
      receiptPath: tx.receiptPath
    }))
  );

  const formattedAllocations = $derived(
    metrics.budgetAllocations.map((alloc) => ({
      id: alloc.id,
      categoryName: alloc.category?.name || 'Kategori',
      categoryType: alloc.category?.categoryType || 'MANDATORY',
      iconName: alloc.category?.iconName || 'category',
      colorHex: alloc.category?.colorHex || '#C9A96A',
      allocatedAmount: alloc.allocatedAmount,
      spentAmount: alloc.spentAmount || 0
    }))
  );
</script>

<div class="space-y-6">
  <!-- Greeting Header -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/[0.07]">
    <div>
      <h1 class="text-2xl sm:text-3xl font-semibold font-display tracking-tight text-[#F2F0EA]">
        Ringkasan Keuangan
      </h1>
      <p class="text-xs sm:text-sm text-[#8E8B96] mt-1">
        Periode: <span class="font-semibold text-[#DFC18A]">{data.currentPeriodKey}</span> • Pantau arus kas dan alokasi anggaran Anda secara real-time.
      </p>
    </div>
    <div class="flex items-center gap-2">
      <a href="/transactions">
        <Button variant="secondary" className="text-xs py-2">
          <Icon name="history" size={16} />
          <span>Riwayat Transaksi</span>
        </Button>
      </a>
      <a href="/budgets">
        <Button variant="primary" className="text-xs py-2">
          <Icon name="pie_chart" size={16} />
          <span>Atur Anggaran</span>
        </Button>
      </a>
    </div>
  </div>

  <!-- 4 Primary Metric Cards -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
      deltaText="Bunga 2.5% p.a."
      deltaType="positive"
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
  <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <!-- Recent Transactions Section (2 Cols) -->
    <div class="lg:col-span-2 space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold font-display text-[#F2F0EA] flex items-center gap-2">
          <Icon name="receipt_long" size={20} className="text-[#C9A96A]" />
          <span>Transaksi Terbaru</span>
        </h2>
        <a href="/transactions" class="text-xs text-[#DFC18A] hover:underline flex items-center gap-1 font-medium">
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
        <h2 class="text-base font-semibold font-display text-[#F2F0EA] flex items-center gap-2">
          <Icon name="pie_chart" size={20} className="text-[#C9A96A]" />
          <span>Alokasi Pos Anggaran</span>
        </h2>
        <a href="/budgets" class="text-xs text-[#DFC18A] hover:underline flex items-center gap-1 font-medium">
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
