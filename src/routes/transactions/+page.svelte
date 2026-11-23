<script lang="ts">
  import { goto } from '$app/navigation';
  import { Button, Card, Icon, Input, Select } from '#lib/components/atoms';
  import { PaginationControl, SearchInput } from '#lib/components/molecules';
  import { QuickTransactionModal, TransactionTable } from '#lib/components/organisms';
  import type { ActionData, PageProps } from './$types';

  let { data, form }: PageProps & { form: ActionData } = $props();

  let isAddModalOpen = $state(false);

  // Filter state
  let currentMonth = $state('');
  let currentType = $state('ALL');
  let currentCategory = $state('ALL');
  let currentAccount = $state('ALL');
  let currentQuery = $state('');

  $effect(() => {
    currentMonth = data.activeFilters.periodMonth;
    currentType = data.activeFilters.typeFilter;
    currentCategory = data.activeFilters.categoryFilter;
    currentAccount = data.activeFilters.accountFilter;
    currentQuery = data.activeFilters.searchQuery;
  });

  function applyFilters(pageNumber = 1): void {
    const searchParameters = new URLSearchParams();
    if (currentMonth) searchParameters.set('month', currentMonth);
    if (currentType && currentType !== 'ALL') searchParameters.set('type', currentType);
    if (currentCategory && currentCategory !== 'ALL') searchParameters.set('categoryId', currentCategory);
    if (currentAccount && currentAccount !== 'ALL') searchParameters.set('accountId', currentAccount);
    if (currentQuery) searchParameters.set('q', currentQuery);
    if (pageNumber > 1) searchParameters.set('page', String(pageNumber));

    goto(`/transactions?${searchParameters.toString()}`);
  }

  const formattedTransactions = $derived(
    data.transactionsData.data.map((tx) => ({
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

  const typeFilterOptions = [
    { value: 'ALL', label: 'Semua Tipe Transaksi' },
    { value: 'INCOME', label: 'Pemasukan' },
    { value: 'EXPENSE', label: 'Pengeluaran' },
    { value: 'TRANSFER', label: 'Transfer Saldo' },
    { value: 'DEBT_PAYMENT', label: 'Cicilan Utang' }
  ];

  const categoryFilterOptions = $derived([
    { value: 'ALL', label: 'Semua Kategori' },
    ...data.budgetCategories.map((cat) => ({ value: cat.id, label: cat.name }))
  ]);

  const accountFilterOptions = $derived([
    { value: 'ALL', label: 'Semua Rekening' },
    ...data.financialAccounts.map((acc) => ({ value: acc.id, label: acc.name }))
  ]);
</script>

<div class="space-y-6">
  <!-- Header Bar -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/[0.07]">
    <div>
      <h1 class="text-2xl sm:text-3xl font-semibold font-display tracking-tight text-[#F2F0EA]">
        Riwayat Transaksi
      </h1>
      <p class="text-xs sm:text-sm text-[#8E8B96] mt-1">
        Kelola dan pantau seluruh mutasi arus kas, filter berdasarkan kategori, serta unggah bukti nota.
      </p>
    </div>
    <Button variant="primary" onclick={() => (isAddModalOpen = true)} className="text-xs py-2.5">
      <Icon name="add" size={16} />
      <span>Tambah Transaksi Baru</span>
    </Button>
  </div>

  <!-- Server Message Alerts -->
  {#if form?.errorMessage}
    <div class="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
      <Icon name="error" size={18} className="text-red-400" />
      <span>{form.errorMessage}</span>
    </div>
  {/if}

  <!-- Filter & Search Toolbar -->
  <Card className="p-4">
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      <!-- Search Input -->
      <div class="lg:col-span-1">
        <SearchInput
          bind:value={currentQuery}
          onsearch={() => applyFilters(1)}
          placeholder="Cari transaksi..."
          className="max-w-none w-full"
        />
      </div>

      <!-- Month Filter -->
      <div>
        <Input
          id="filter-month"
          type="month"
          bind:value={currentMonth}
          oninput={() => applyFilters(1)}
          className="py-2.5 text-xs"
        />
      </div>

      <!-- Type Filter -->
      <div>
        <Select
          id="filter-type"
          bind:value={currentType}
          options={typeFilterOptions}
          onchange={() => applyFilters(1)}
          className="py-2.5 text-xs"
        />
      </div>

      <!-- Category Filter -->
      <div>
        <Select
          id="filter-category"
          bind:value={currentCategory}
          options={categoryFilterOptions}
          onchange={() => applyFilters(1)}
          className="py-2.5 text-xs"
        />
      </div>

      <!-- Account Filter -->
      <div>
        <Select
          id="filter-account"
          bind:value={currentAccount}
          options={accountFilterOptions}
          onchange={() => applyFilters(1)}
          className="py-2.5 text-xs"
        />
      </div>
    </div>
  </Card>

  <!-- Table Card with 4-State UI Matrix -->
  <Card className="p-4 sm:p-5">
    <TransactionTable
      transactions={formattedTransactions}
      onopenadd={() => (isAddModalOpen = true)}
      ondelete={(id) => {}}
    />

    <!-- Pagination Control -->
    {#if data.transactionsData.totalRecords > 0}
      <div class="mt-4">
        <PaginationControl
          currentPage={data.transactionsData.currentPage}
          totalRecords={data.transactionsData.totalRecords}
          recordsPerPage={data.transactionsData.recordsPerPage}
          onpagechange={(nextPage) => applyFilters(nextPage)}
        />
      </div>
    {/if}
  </Card>

  <!-- Add Transaction Modal -->
  <QuickTransactionModal
    isOpen={isAddModalOpen}
    accountOptions={data.financialAccounts.map((acc) => ({
      value: acc.id,
      label: `${acc.name} (Rp ${acc.balance.toLocaleString('id-ID')})`
    }))}
    categoryOptions={data.budgetCategories.map((cat) => ({
      value: cat.id,
      label: cat.name,
      flowType: cat.flowType
    }))}
    debtOptions={data.debtRecords
      .filter((d) => d.status !== 'PAID')
      .map((debt) => ({
        value: debt.id,
        label: `${debt.creditorName} (Sisa: Rp ${debt.remainingAmount.toLocaleString('id-ID')})`
      }))}
    onclose={() => (isAddModalOpen = false)}
  />
</div>
