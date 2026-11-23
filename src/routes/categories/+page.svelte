<script lang="ts">
  import { enhance } from '$app/forms';
  import { Badge, Button, Card, Icon, Input, Select } from '#lib/components/atoms';
  import { FormField, ModalDialog } from '#lib/components/molecules';
  import type { ActionData, PageProps } from './$types';
  import type { BudgetCategoryEntity } from '#lib/modules/financial';

  let { data, form }: PageProps & { form: ActionData } = $props();

  let activeTab = $state<'ALL' | 'EXPENSE' | 'INCOME'>('ALL');
  let isAddEditModalOpen = $state(false);
  let isDeleteModalOpen = $state(false);
  let isSubmitting = $state(false);

  // Form State for Add / Edit
  let editingCategoryId = $state<string | null>(null);
  let nameInput = $state('');
  let flowTypeInput = $state<'EXPENSE' | 'INCOME'>('EXPENSE');
  let categoryTypeInput = $state<'MANDATORY' | 'OPTIONAL'>('MANDATORY');
  let incomeTypeInput = $state<'FIXED' | 'VARIABLE'>('FIXED');
  let iconNameInput = $state('category');
  let colorHexInput = $state('#C9A96A');
  let nameErrorMessage = $state('');

  // Selected Category for Deletion
  let deletingCategory = $state<BudgetCategoryEntity | null>(null);

  const presetIcons = [
    'restaurant',
    'home',
    'directions_car',
    'receipt',
    'shopping_bag',
    'school',
    'sports_esports',
    'local_cafe',
    'favorite',
    'payments',
    'terminal',
    'trending_up',
    'card_giftcard',
    'savings',
    'medical_services',
    'flight'
  ];

  const presetColors = [
    '#C9A96A',
    '#6FCF97',
    '#7FB4E8',
    '#E8B47F',
    '#C79BE0',
    '#E07A7A',
    '#7FD0C9',
    '#D9A65C',
    '#A7B87F'
  ];

  const filteredCategories = $derived(
    activeTab === 'ALL'
      ? data.categories
      : data.categories.filter((cat) => cat.flowType === activeTab)
  );

  function openCreateModal(): void {
    editingCategoryId = null;
    nameInput = '';
    flowTypeInput = 'EXPENSE';
    categoryTypeInput = 'MANDATORY';
    incomeTypeInput = 'FIXED';
    iconNameInput = 'shopping_bag';
    colorHexInput = '#C9A96A';
    nameErrorMessage = '';
    isAddEditModalOpen = true;
  }

  function openEditModal(category: BudgetCategoryEntity): void {
    editingCategoryId = category.id;
    nameInput = category.name;
    flowTypeInput = category.flowType;
    categoryTypeInput = category.categoryType || 'MANDATORY';
    incomeTypeInput = category.incomeType || 'FIXED';
    iconNameInput = category.iconName || 'category';
    colorHexInput = category.colorHex || '#C9A96A';
    nameErrorMessage = '';
    isAddEditModalOpen = true;
  }

  function openDeleteConfirm(category: BudgetCategoryEntity): void {
    deletingCategory = category;
    isDeleteModalOpen = true;
  }

  function validateNameRealtime(): void {
    if (!nameInput.trim()) {
      nameErrorMessage = 'Nama kategori wajib diisi.';
    } else if (nameInput.trim().length < 2) {
      nameErrorMessage = 'Nama minimal 2 karakter.';
    } else {
      nameErrorMessage = '';
    }
  }
</script>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/[0.07]">
    <div>
      <h1 class="text-2xl sm:text-3xl font-semibold font-display tracking-tight text-[#F2F0EA]">
        Kelola Kategori Keuangan
      </h1>
      <p class="text-xs sm:text-sm text-[#8E8B96] mt-1">
        Atur kategori pemasukan dan pos pengeluaran untuk pengelompokan transaksi & anggaran bulanan.
      </p>
    </div>
    <div class="flex items-center gap-2">
      <Button variant="primary" onclick={openCreateModal} className="text-xs py-2.5 gap-1.5 shadow-xs">
        <Icon name="add" size={16} />
        <span>Tambah Kategori</span>
      </Button>
    </div>
  </div>

  <!-- Server Message Alerts -->
  {#if form?.errorMessage}
    <div class="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
      <Icon name="error" size={16} />
      <span>{form.errorMessage}</span>
    </div>
  {/if}
  {#if form?.success && form?.message}
    <div class="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
      <Icon name="check_circle" size={16} />
      <span>{form.message}</span>
    </div>
  {/if}

  <!-- Tab Filter (Semua, Pengeluaran, Pemasukan) -->
  <div class="flex items-center gap-2 border-b border-white/[0.08] pb-3 overflow-x-auto">
    <button
      type="button"
      onclick={() => (activeTab = 'ALL')}
      class="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer {activeTab ===
      'ALL'
        ? 'bg-[#C9A96A]/20 text-[#DFC18A] border border-[#C9A96A]/30'
        : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
    >
      <Icon name="category" size={16} />
      <span>Semua Kategori ({data.categories.length})</span>
    </button>

    <button
      type="button"
      onclick={() => (activeTab = 'EXPENSE')}
      class="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer {activeTab ===
      'EXPENSE'
        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
        : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
    >
      <Icon name="arrow_upward" size={16} />
      <span>Pengeluaran ({data.expenseCount})</span>
    </button>

    <button
      type="button"
      onclick={() => (activeTab = 'INCOME')}
      class="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer {activeTab ===
      'INCOME'
        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
        : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
    >
      <Icon name="arrow_downward" size={16} />
      <span>Pemasukan ({data.incomeCount})</span>
    </button>
  </div>

  <!-- Categories Grid Cards -->
  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
    {#each filteredCategories as category (category.id)}
      <Card isHoverable={true} className="p-4 bg-[#141419] border border-white/10 hover:border-white/20 transition-all rounded-2xl flex flex-col justify-between">
        <div>
          <!-- Icon & Type Badge Header -->
          <div class="flex items-center justify-between mb-3">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
              style="background-color: {category.colorHex}22; color: {category.colorHex}; border: 1px solid {category.colorHex}40;"
            >
              <Icon name={category.iconName} size={22} />
            </div>

            <div class="flex items-center gap-1.5">
              {#if category.flowType === 'INCOME'}
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Pemasukan
                </span>
              {:else}
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                  Pengeluaran
                </span>
              {/if}
            </div>
          </div>

          <!-- Category Name & Subtype Info -->
          <h3 class="font-semibold text-base text-[#F2F0EA] leading-tight truncate" title={category.name}>
            {category.name}
          </h3>

          <p class="text-xs text-[#8E8B96] mt-1 flex items-center gap-1.5">
            {#if category.flowType === 'INCOME'}
              <span>{category.incomeType === 'FIXED' ? 'Pemasukan Tetap (Gaji)' : 'Pemasukan Variabel'}</span>
            {:else}
              <span>{category.categoryType === 'MANDATORY' ? 'Pos Wajib (Bulanan)' : 'Pos Opsional (Bulanan)'}</span>
            {/if}
          </p>
        </div>

        <!-- Action Buttons -->
        <div class="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-end gap-2">
          <button
            type="button"
            onclick={() => openEditModal(category)}
            class="p-2 rounded-lg text-[#8E8B96] hover:text-[#DFC18A] hover:bg-white/5 transition-colors cursor-pointer text-xs flex items-center gap-1 font-medium"
            title="Edit Kategori"
          >
            <Icon name="edit" size={16} />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onclick={() => openDeleteConfirm(category)}
            class="p-2 rounded-lg text-[#8E8B96] hover:text-rose-400 hover:bg-white/5 transition-colors cursor-pointer text-xs flex items-center gap-1 font-medium"
            title="Hapus Kategori"
          >
            <Icon name="delete" size={16} />
            <span>Hapus</span>
          </button>
        </div>
      </Card>
    {/each}
  </div>
</div>

<!-- Modal Dialog: Tambah / Edit Kategori -->
<ModalDialog
  isOpen={isAddEditModalOpen}
  title={editingCategoryId ? 'Edit Kategori Keuangan' : 'Tambah Kategori Baru'}
  onclose={() => (isAddEditModalOpen = false)}
>
  {#snippet footer()}
    <Button variant="ghost" onclick={() => (isAddEditModalOpen = false)}>Batal</Button>
    <Button
      type="submit"
      form="category-form"
      variant="primary"
      disabled={isSubmitting || !!nameErrorMessage || !nameInput.trim()}
      isLoading={isSubmitting}
      loadingText="Menyimpan..."
    >
      <Icon name="check" size={16} />
      <span>{editingCategoryId ? 'Simpan Perubahan' : 'Tambah Kategori'}</span>
    </Button>
  {/snippet}

  <form
    id="category-form"
    method="POST"
    action={editingCategoryId ? '?/update' : '?/create'}
    use:enhance={() => {
      isSubmitting = true;
      return async ({ update }) => {
        await update();
        isSubmitting = false;
        isAddEditModalOpen = false;
      };
    }}
    class="space-y-4"
  >
    {#if editingCategoryId}
      <input type="hidden" name="id" value={editingCategoryId} />
    {/if}

    <!-- Tipe Arus Kas (Pemasukan vs Pengeluaran) -->
    <FormField label="Tipe Arus Kas" htmlFor="cat-flow-type" required={true}>
      <div class="grid grid-cols-2 gap-2 p-1 bg-[#17171C] rounded-xl border border-white/10">
        <button
          type="button"
          onclick={() => (flowTypeInput = 'EXPENSE')}
          class="py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all {flowTypeInput ===
          'EXPENSE'
            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
            : 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
        >
          <Icon name="arrow_upward" size={16} />
          <span>Pengeluaran</span>
        </button>

        <button
          type="button"
          onclick={() => (flowTypeInput = 'INCOME')}
          class="py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all {flowTypeInput ===
          'INCOME'
            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
            : 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
        >
          <Icon name="arrow_downward" size={16} />
          <span>Pemasukan</span>
        </button>
      </div>
      <input type="hidden" name="flowType" value={flowTypeInput} />
    </FormField>

    <!-- Nama Kategori -->
    <FormField label="Nama Kategori" htmlFor="cat-name" required={true}>
      <Input
        id="cat-name"
        name="name"
        type="text"
        placeholder={flowTypeInput === 'INCOME' ? 'mis. Gaji, Bonus, Freelance' : 'mis. Makanan, Transport, Belanja'}
        bind:value={nameInput}
        required={true}
        errorMessage={nameErrorMessage}
        oninput={validateNameRealtime}
        onblur={validateNameRealtime}
      />
    </FormField>

    <!-- Sub-Type Field -->
    {#if flowTypeInput === 'EXPENSE'}
      <FormField label="Kelompok Pos Anggaran" htmlFor="cat-type">
        <select
          id="cat-type"
          name="categoryType"
          bind:value={categoryTypeInput}
          class="w-full px-4 py-2.5 rounded-xl bg-[#17171C] text-[#F2F0EA] border border-white/10 text-xs outline-none focus:border-[#C9A96A] cursor-pointer"
        >
          <option value="MANDATORY">Pos Wajib (Kebutuhan Pokok / Must-have bulanan)</option>
          <option value="OPTIONAL">Pos Opsional (Keinginan / Discretionary)</option>
        </select>
      </FormField>
    {:else}
      <FormField label="Karakteristik Pemasukan" htmlFor="inc-type">
        <select
          id="inc-type"
          name="incomeType"
          bind:value={incomeTypeInput}
          class="w-full px-4 py-2.5 rounded-xl bg-[#17171C] text-[#F2F0EA] border border-white/10 text-xs outline-none focus:border-[#C9A96A] cursor-pointer"
        >
          <option value="FIXED">Pemasukan Tetap (Gaji Pokok / Rutin)</option>
          <option value="VARIABLE">Pemasukan Variabel (Proyek, Dividen, Jastip)</option>
        </select>
      </FormField>
    {/if}

    <!-- Visual Icon Selector -->
    <FormField label="Pilih Ikon" htmlFor="cat-icon">
      <div class="grid grid-cols-8 gap-2 p-2 bg-[#17171C] rounded-xl border border-white/10 max-h-36 overflow-y-auto">
        {#each presetIcons as iconItem}
          <button
            type="button"
            onclick={() => (iconNameInput = iconItem)}
            class="w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer {iconNameInput ===
            iconItem
              ? 'bg-[#C9A96A] text-[#14110A] font-bold shadow-xs'
              : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
            title={iconItem}
          >
            <Icon name={iconItem} size={18} />
          </button>
        {/each}
      </div>
      <input type="hidden" name="iconName" value={iconNameInput} />
    </FormField>

    <!-- Visual Color Selector -->
    <FormField label="Pilih Warna Aksen" htmlFor="cat-color">
      <div class="flex items-center gap-2 p-2 bg-[#17171C] rounded-xl border border-white/10 overflow-x-auto">
        {#each presetColors as colorItem}
          <button
            type="button"
            onclick={() => (colorHexInput = colorItem)}
            class="w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer {colorHexInput ===
            colorItem
              ? 'ring-2 ring-white scale-110'
              : 'hover:scale-105 opacity-80 hover:opacity-100'}"
            style="background-color: {colorItem};"
            title={colorItem}
          >
            {#if colorHexInput === colorItem}
              <Icon name="check" size={14} className="text-[#14110A]" />
            {/if}
          </button>
        {/each}
      </div>
      <input type="hidden" name="colorHex" value={colorHexInput} />
    </FormField>
  </form>
</ModalDialog>

<!-- Modal Dialog: Konfirmasi Hapus Kategori -->
<ModalDialog
  isOpen={isDeleteModalOpen}
  title="Hapus Kategori"
  onclose={() => (isDeleteModalOpen = false)}
>
  {#snippet footer()}
    <Button variant="ghost" onclick={() => (isDeleteModalOpen = false)}>Batal</Button>
    <Button
      type="submit"
      form="delete-category-form"
      variant="danger"
      disabled={isSubmitting}
      isLoading={isSubmitting}
      loadingText="Menghapus..."
    >
      <Icon name="delete" size={16} />
      <span>Hapus Kategori</span>
    </Button>
  {/snippet}

  <div class="space-y-4">
    <p class="text-sm text-[#8E8B96] leading-relaxed">
      Apakah Anda yakin ingin menghapus kategori <b class="text-[#F2F0EA]">{deletingCategory?.name}</b>?
    </p>
    <p class="text-xs text-amber-400/90 leading-relaxed p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
      Perhatian: Kategori dilarang dihapus jika masih memiliki relasi transaksi mutasi atau alokasi pos anggaran aktif.
    </p>

    <form
      id="delete-category-form"
      method="POST"
      action="?/delete"
      use:enhance={() => {
        isSubmitting = true;
        return async ({ update }) => {
          await update();
          isSubmitting = false;
          isDeleteModalOpen = false;
        };
      }}
    >
      <input type="hidden" name="id" value={deletingCategory?.id} />
    </form>
  </div>
</ModalDialog>
