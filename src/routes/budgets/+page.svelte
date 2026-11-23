<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { Button, Card, Icon, Input, Select } from '#lib/components/atoms';
  import { FormField, ModalDialog } from '#lib/components/molecules';
  import { BudgetAllocationGrid } from '#lib/components/organisms';
  import type { ActionData, PageProps } from './$types';

  let { data, form }: PageProps & { form: ActionData } = $props();

  let isSetModalOpen = $state(false);
  let isPeriodModalOpen = $state(false);
  let isSubmitting = $state(false);

  // Form State for Set Allocation
  let selectedCategoryId = $state('');
  let allocatedAmountInput = $state('');
  let amountError = $state('');

  // Form State for Period & Auto-Sweep
  let selectedAutoSweepAccountId = $state('');

  $effect(() => {
    selectedAutoSweepAccountId = data.currentPeriod?.autoSweepAccountId || '';
  });

  const currentSweepTargetAccount = $derived(
    data.currentPeriod?.autoSweepAccountId
      ? data.financialAccounts.find((account) => account.id === data.currentPeriod?.autoSweepAccountId) || null
      : null
  );

  $effect(() => {
    if (!selectedCategoryId && data.categories.length > 0) {
      selectedCategoryId = data.categories[0].id;
    }
  });

  function validateAllocationRealtime(): void {
    const numericValue = parseFloat(allocatedAmountInput);
    if (allocatedAmountInput !== '' && (isNaN(numericValue) || numericValue < 0)) {
      amountError = 'Nominal alokasi tidak boleh negatif.';
    } else {
      amountError = '';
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

  const formattedAllocations = $derived(
    data.allocations.map((alloc) => ({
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
  <!-- Header -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/[0.07]">
    <div>
      <h1 class="text-2xl sm:text-3xl font-semibold font-display tracking-tight text-[#F2F0EA]">
        Alokasi Anggaran Bulanan
      </h1>
      <p class="text-xs sm:text-sm text-[#8E8B96] mt-1">
        Atur batasan belanja pos wajib & opsional, target pemasukan, serta simulasikan auto-sweep sisa kuota.
      </p>
    </div>
    <div class="flex items-center gap-2">
      <Button variant="secondary" onclick={() => (isPeriodModalOpen = true)} className="text-xs py-2.5">
        <Icon name="tune" size={16} />
        <span>Target & Auto-Sweep</span>
      </Button>
      <Button variant="primary" onclick={() => (isSetModalOpen = true)} className="text-xs py-2.5">
        <Icon name="add" size={16} />
        <span>Atur Kuota Pos</span>
      </Button>
    </div>
  </div>

  <!-- Server Message Alerts -->
  {#if form?.errorMessage}
    <div class="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
      <Icon name="error" size={18} className="text-red-400" />
      <span>{form.errorMessage}</span>
    </div>
  {/if}

  <!-- Target & Unallocated Balance Summary Grid -->
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <Card className="p-5">
      <span class="text-xs font-semibold uppercase tracking-wider text-[#8E8B96]">Target Pemasukan</span>
      <div class="text-2xl font-semibold font-display text-emerald-400 mt-1 money">
        {formatRupiah(data.summary.totalTargetIncome)}
      </div>
      <div class="text-xs text-[#5E5B66] mt-1">
        Tetap: {formatRupiah(data.currentPeriod?.targetIncomeFix || 0)} • Potensi: {formatRupiah(data.currentPeriod?.targetIncomePot || 0)}
      </div>
    </Card>

    <Card className="p-5">
      <span class="text-xs font-semibold uppercase tracking-wider text-[#8E8B96]">Total Kuota Teralokasi</span>
      <div class="text-2xl font-semibold font-display text-[#DFC18A] mt-1 money">
        {formatRupiah(data.summary.totalAllocated)}
      </div>
      <div class="text-xs text-[#5E5B66] mt-1">
        {data.allocations.length} Pos Anggaran Dikonfigurasi
      </div>
    </Card>

    <Card className="p-5">
      <span class="text-xs font-semibold uppercase tracking-wider text-[#8E8B96]">Sisa Belum Dialokasikan</span>
      <div class="text-2xl font-semibold font-display text-[#F2F0EA] mt-1 money">
        {formatRupiah(data.summary.unallocatedAmount)}
      </div>
      <div class="text-xs text-[#5E5B66] mt-1">
        {data.summary.unallocatedAmount > 0 ? 'Dapat dialokasikan ke pos lain' : 'Seluruh target terdistribusi'}
      </div>
    </Card>
  </div>

  <!-- Allocations Grid Component -->
  <Card className="p-5">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-base font-semibold font-display text-[#F2F0EA] flex items-center gap-2">
        <Icon name="pie_chart" size={18} className="text-[#C9A96A]" />
        <span>Pos Anggaran Bulan {data.selectedPeriodKey}</span>
      </h3>
      <span class="text-xs text-[#8E8B96]">Batas Kuota vs Realisasi</span>
    </div>

    <BudgetAllocationGrid
      allocations={formattedAllocations}
      autoSweepTargetAccountName={currentSweepTargetAccount?.name || null}
    />
  </Card>

  <!-- Modal: Set / Adjust Allocation -->
  <ModalDialog
    isOpen={isSetModalOpen}
    title="Atur Kuota Pos Anggaran"
    onclose={() => (isSetModalOpen = false)}
  >
    {#snippet footer()}
      <Button variant="ghost" onclick={() => (isSetModalOpen = false)}>Batal</Button>
      <Button
        type="submit"
        form="set-allocation-form"
        variant="primary"
        disabled={isSubmitting || !!amountError}
        isLoading={isSubmitting}
        loadingText="Menyimpan..."
      >
        <Icon name="check" size={16} />
        <span>Simpan Kuota</span>
      </Button>
    {/snippet}

    <form
      id="set-allocation-form"
      method="POST"
      action="?/setAllocation"
      use:enhance={() => {
        isSubmitting = true;
        return async ({ update }) => {
          await update();
          isSubmitting = false;
          isSetModalOpen = false;
        };
      }}
      class="space-y-4"
    >
      <input type="hidden" name="periodId" value={data.currentPeriod?.id || data.selectedPeriodKey} />

      <FormField label="Pilih Kategori Pos" htmlFor="alloc-category" required={true}>
        <Select
          id="alloc-category"
          name="categoryId"
          bind:value={selectedCategoryId}
          options={data.categories.map((c) => ({ value: c.id, label: `${c.name} (${c.categoryType === 'MANDATORY' ? 'Pos Wajib' : 'Pos Opsional'})` }))}
        />
      </FormField>

      <FormField label="Nominal Kuota Bulanan (Rp)" htmlFor="alloc-amount" required={true}>
        <Input
          id="alloc-amount"
          name="allocatedAmount"
          type="number"
          step="10000"
          placeholder="mis. 1500000"
          bind:value={allocatedAmountInput}
          required={true}
          errorMessage={amountError}
          oninput={validateAllocationRealtime}
          onblur={validateAllocationRealtime}
        />
      </FormField>
    </form>
  </ModalDialog>

  <!-- Modal: Create / Update Period Target & Auto-Sweep -->
  <ModalDialog
    isOpen={isPeriodModalOpen}
    title="Atur Target Pemasukan & Auto-Sweep"
    onclose={() => (isPeriodModalOpen = false)}
  >
    {#snippet footer()}
      <Button variant="ghost" onclick={() => (isPeriodModalOpen = false)}>Batal</Button>
      <Button
        type="submit"
        form="period-form"
        variant="primary"
        disabled={isSubmitting}
        isLoading={isSubmitting}
        loadingText="Menyimpan..."
      >
        <Icon name="check" size={16} />
        <span>Simpan Konfigurasi</span>
      </Button>
    {/snippet}

    <form
      id="period-form"
      method="POST"
      action="?/createPeriod"
      use:enhance={() => {
        isSubmitting = true;
        return async ({ update }) => {
          await update();
          isSubmitting = false;
          isPeriodModalOpen = false;
        };
      }}
      class="space-y-4"
    >
      <FormField label="Periode Anggaran (YYYY-MM)" htmlFor="target-period-key" required={true}>
        <Input
          id="target-period-key"
          name="periodKey"
          type="month"
          value={data.selectedPeriodKey}
          required={true}
        />
      </FormField>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
        <FormField label="Pemasukan Tetap (Gaji)" htmlFor="target-income-fix" required={true}>
          <Input
            id="target-income-fix"
            name="targetIncomeFix"
            type="number"
            step="100000"
            value={data.currentPeriod?.targetIncomeFix || 12500000}
            required={true}
          />
        </FormField>

        <FormField label="Pemasukan Potensi (Freelance)" htmlFor="target-income-pot" required={true}>
          <Input
            id="target-income-pot"
            name="targetIncomePot"
            type="number"
            step="100000"
            value={data.currentPeriod?.targetIncomePot || 3500000}
            required={true}
          />
        </FormField>
      </div>

      <!-- Rekening Tujuan Auto-Sweep -->
      <FormField
        label="Rekening Tujuan Auto-Sweep"
        htmlFor="target-auto-sweep-account"
        helperText="Sisa kuota anggaran bulanan yang belum terpakai akan otomatis dipindahkan ke rekening ini pada penutupan buku."
      >
        <Select
          id="target-auto-sweep-account"
          name="autoSweepAccountId"
          bind:value={selectedAutoSweepAccountId}
          options={[
            { value: '', label: 'Nonaktifkan Auto-Sweep' },
            ...data.financialAccounts.map((account) => ({
              value: account.id,
              label: `${account.name} (${account.type === 'SAVINGS' ? 'Tabungan' : 'Rekening Biasa'})`
            }))
          ]}
        />
      </FormField>
    </form>
  </ModalDialog>
</div>
