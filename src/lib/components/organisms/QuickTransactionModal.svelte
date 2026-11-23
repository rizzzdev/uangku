<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Icon, Input, Select, type SelectOptionItem } from '../atoms';
  import { FormField, ModalDialog } from '../molecules';

  export interface TransactionCategoryOptionItem extends SelectOptionItem {
    flowType?: 'INCOME' | 'EXPENSE';
  }

  interface QuickTransactionModalProperties {
    isOpen: boolean;
    accountOptions: SelectOptionItem[];
    categoryOptions: TransactionCategoryOptionItem[];
    debtOptions?: SelectOptionItem[];
    onclose: () => void;
  }

  let {
    isOpen,
    accountOptions,
    categoryOptions,
    debtOptions = [],
    onclose
  }: QuickTransactionModalProperties = $props();

  let transactionType = $state<'EXPENSE' | 'INCOME' | 'TRANSFER' | 'DEBT_PAYMENT'>('EXPENSE');
  let amountInput = $state('');
  let accountIdInput = $state('');
  let toAccountIdInput = $state('');
  let categoryIdInput = $state('');
  let debtRecordIdInput = $state('');
  let descriptionInput = $state('');
  let transactionDateInput = $state(new Date().toISOString().slice(0, 10));

  // Filtered categories according to active transaction type
  const expenseCategories = $derived(
    categoryOptions.filter((cat) => cat.flowType === 'EXPENSE' || !cat.flowType)
  );
  const incomeCategories = $derived(
    categoryOptions.filter((cat) => cat.flowType === 'INCOME')
  );

  // Auto-select initial options when opened or when type changes
  $effect(() => {
    if (!accountIdInput && accountOptions.length > 0) {
      accountIdInput = accountOptions[0].value;
    }
    if (!toAccountIdInput && accountOptions.length > 1) {
      toAccountIdInput = accountOptions[1].value;
    }
    if (debtOptions.length > 0 && !debtRecordIdInput) {
      debtRecordIdInput = debtOptions[0].value;
    }
  });

  $effect(() => {
    if (transactionType === 'EXPENSE') {
      if (expenseCategories.length > 0 && !expenseCategories.some((c) => c.value === categoryIdInput)) {
        categoryIdInput = expenseCategories[0].value;
      }
    } else if (transactionType === 'INCOME') {
      if (incomeCategories.length > 0 && !incomeCategories.some((c) => c.value === categoryIdInput)) {
        categoryIdInput = incomeCategories[0].value;
      }
    }
  });

  // Client-side Instant Validation State
  let amountErrorMessage = $state('');
  let descriptionErrorMessage = $state('');
  let transferErrorMessage = $state('');
  let isSubmitting = $state(false);

  function validateAmountRealtime(): void {
    const numericValue = parseFloat(amountInput);
    if (!amountInput || isNaN(numericValue) || numericValue <= 0) {
      amountErrorMessage = 'Nominal harus berupa angka lebih besar dari 0.';
    } else {
      amountErrorMessage = '';
    }
  }

  function validateDescriptionRealtime(): void {
    if (!descriptionInput.trim()) {
      descriptionErrorMessage = 'Deskripsi transaksi wajib diisi.';
    } else if (descriptionInput.trim().length < 3) {
      descriptionErrorMessage = 'Deskripsi minimal 3 karakter.';
    } else {
      descriptionErrorMessage = '';
    }
  }

  function validateTransferAccounts(): void {
    if (transactionType === 'TRANSFER' && accountIdInput === toAccountIdInput) {
      transferErrorMessage = 'Rekening asal dan tujuan tidak boleh sama.';
    } else {
      transferErrorMessage = '';
    }
  }

  function handleTypeChange(newType: 'EXPENSE' | 'INCOME' | 'TRANSFER' | 'DEBT_PAYMENT'): void {
    transactionType = newType;
    transferErrorMessage = '';
    validateTransferAccounts();
  }
</script>

<ModalDialog {isOpen} title="Tambah Transaksi Cepat" {onclose}>
  {#snippet footer()}
    <Button variant="ghost" onclick={onclose}>Batal</Button>
    <Button
      type="submit"
      form="quick-transaction-form"
      variant="primary"
      disabled={isSubmitting || !!amountErrorMessage || !!descriptionErrorMessage || !!transferErrorMessage}
      isLoading={isSubmitting}
      loadingText="Menyimpan..."
    >
      <Icon name="check" size={16} />
      <span>Simpan Transaksi</span>
    </Button>
  {/snippet}

  <div class="space-y-4">
    <!-- Type Selector (4 Types: Pengeluaran, Pemasukan, Transfer, Bayar Utang) -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#17171C] rounded-xl border border-white/10 shrink-0">
      <button
        type="button"
        onclick={() => handleTypeChange('EXPENSE')}
        class="py-2.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all {transactionType ===
        'EXPENSE'
          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 shadow-xs'
          : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
      >
        <Icon name="arrow_upward" size={15} />
        <span class="whitespace-nowrap">Pengeluaran</span>
      </button>

      <button
        type="button"
        onclick={() => handleTypeChange('INCOME')}
        class="py-2.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all {transactionType ===
        'INCOME'
          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-xs'
          : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
      >
        <Icon name="arrow_downward" size={15} />
        <span class="whitespace-nowrap">Pemasukan</span>
      </button>

      <button
        type="button"
        onclick={() => handleTypeChange('TRANSFER')}
        class="py-2.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all {transactionType ===
        'TRANSFER'
          ? 'bg-[#C9A96A]/20 text-[#DFC18A] border border-[#C9A96A]/30 shadow-xs'
          : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
      >
        <Icon name="swap_horiz" size={15} />
        <span class="whitespace-nowrap">Transfer</span>
      </button>

      <button
        type="button"
        onclick={() => handleTypeChange('DEBT_PAYMENT')}
        class="py-2.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all {transactionType ===
        'DEBT_PAYMENT'
          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-xs'
          : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
      >
        <Icon name="payments" size={15} />
        <span class="whitespace-nowrap">Bayar Utang</span>
      </button>
    </div>

    <!-- Form with SvelteKit enhance & Double Submit Lock -->
    <form
      id="quick-transaction-form"
      method="POST"
      action="/transactions?/create"
      enctype="multipart/form-data"
      use:enhance={() => {
        isSubmitting = true;
        return async ({ update }) => {
          await update();
          isSubmitting = false;
          onclose();
        };
      }}
      class="space-y-4"
    >
      <input type="hidden" name="type" value={transactionType} />

      <!-- Baris 1: Nominal (Rp) & Tanggal Transaksi (Sejajar 1 Baris) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
        <FormField label="Nominal (Rp)" htmlFor="quick-amount" required={true}>
          <Input
            id="quick-amount"
            name="amount"
            type="number"
            step="1000"
            placeholder="mis. 50000"
            bind:value={amountInput}
            required={true}
            errorMessage={amountErrorMessage}
            oninput={validateAmountRealtime}
            onblur={validateAmountRealtime}
          />
        </FormField>

        <FormField label="Tanggal Transaksi" htmlFor="quick-date" required={true}>
          <Input
            id="quick-date"
            name="transactionDate"
            type="date"
            bind:value={transactionDateInput}
            required={true}
          />
        </FormField>
      </div>

      <!-- Baris 2: Dynamic Fields per Transaction Type (Sejajar 2 Kolom) -->
      {#if transactionType === 'TRANSFER'}
        <!-- Mode 1: TRANSFER (Rekening Asal -> Rekening Tujuan) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
          <FormField label="Rekening Asal (Sumber)" htmlFor="quick-account-from" required={true}>
            <Select
              id="quick-account-from"
              name="accountId"
              bind:value={accountIdInput}
              options={accountOptions}
              onchange={validateTransferAccounts}
            />
          </FormField>
          <FormField label="Rekening Tujuan" htmlFor="quick-account-to" required={true}>
            <Select
              id="quick-account-to"
              name="toAccountId"
              bind:value={toAccountIdInput}
              options={accountOptions}
              errorMessage={transferErrorMessage}
              onchange={validateTransferAccounts}
            />
          </FormField>
        </div>
      {:else if transactionType === 'DEBT_PAYMENT'}
        <!-- Mode 2: DEBT PAYMENT (Rekening Pembayaran -> Catatan Utang / Pinjaman) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
          <FormField label="Rekening Pembayaran" htmlFor="quick-account-debt" required={true}>
            <Select
              id="quick-account-debt"
              name="accountId"
              bind:value={accountIdInput}
              options={accountOptions}
            />
          </FormField>

          <FormField label="Catatan Utang / Pinjaman" htmlFor="quick-debt-record" required={true}>
            {#if debtOptions.length > 0}
              <Select
                id="quick-debt-record"
                name="debtRecordId"
                bind:value={debtRecordIdInput}
                options={debtOptions}
              />
            {:else}
              <div class="h-10 px-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-[#8E8B96] flex items-center">
                Tidak ada utang aktif yang belum lunas.
              </div>
            {/if}
          </FormField>
        </div>
      {:else if transactionType === 'INCOME'}
        <!-- Mode 3: INCOME (Rekening Penerima -> Kategori Pemasukan) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
          <FormField label="Rekening Penerima" htmlFor="quick-account-income" required={true}>
            <Select
              id="quick-account-income"
              name="accountId"
              bind:value={accountIdInput}
              options={accountOptions}
            />
          </FormField>

          <FormField label="Kategori Pemasukan" htmlFor="quick-category-income" required={true}>
            <Select
              id="quick-category-income"
              name="categoryId"
              bind:value={categoryIdInput}
              options={incomeCategories.length > 0 ? incomeCategories : categoryOptions}
            />
          </FormField>
        </div>
      {:else}
        <!-- Mode 4: EXPENSE (Rekening Sumber -> Kategori Pengeluaran) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
          <FormField label="Rekening Sumber" htmlFor="quick-account-expense" required={true}>
            <Select
              id="quick-account-expense"
              name="accountId"
              bind:value={accountIdInput}
              options={accountOptions}
            />
          </FormField>

          <FormField label="Kategori Pengeluaran" htmlFor="quick-category-expense" required={true}>
            <Select
              id="quick-category-expense"
              name="categoryId"
              bind:value={categoryIdInput}
              options={expenseCategories.length > 0 ? expenseCategories : categoryOptions}
            />
          </FormField>
        </div>
      {/if}

      <!-- Baris 3: Deskripsi / Catatan -->
      <FormField label="Deskripsi / Catatan" htmlFor="quick-description" required={true}>
        <Input
          id="quick-description"
          name="description"
          type="text"
          placeholder={transactionType === 'INCOME'
            ? 'mis. Gaji Bulanan, Fee Freelance, Dividen'
            : transactionType === 'DEBT_PAYMENT'
            ? 'mis. Cicilan ke-6 Laptop, Pelunasan kas'
            : transactionType === 'TRANSFER'
            ? 'mis. Top-up e-wallet, Pindah ke tabungan darurat'
            : 'mis. Makan siang, Bensin, Kost bulanan'}
          bind:value={descriptionInput}
          required={true}
          errorMessage={descriptionErrorMessage}
          oninput={validateDescriptionRealtime}
          onblur={validateDescriptionRealtime}
        />
      </FormField>

      <!-- Baris 4: Upload Bukti Struk (Baris Tersendiri) -->
      <FormField label="Upload Bukti Struk (Opsional)" htmlFor="quick-receipt" helperText="Maks. 5MB (JPG, PNG, WebP)">
        <div class="w-full relative">
          <input
            id="quick-receipt"
            name="receipt"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="w-full text-xs text-[#8E8B96] file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#C9A96A]/15 file:text-[#DFC18A] hover:file:bg-[#C9A96A]/25 cursor-pointer bg-white/[0.03] border border-white/10 rounded-xl p-1.5 focus:border-[#C9A96A]/50 transition-colors"
          />
        </div>
      </FormField>
    </form>
  </div>
</ModalDialog>
