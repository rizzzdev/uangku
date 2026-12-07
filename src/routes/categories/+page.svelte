<script lang="ts">
	import { enhance } from '$app/forms';
	import { Badge, Button, Card, Icon, Input, Select } from '#lib/components/atoms';
	import { FormField, ModalDialog } from '#lib/components/molecules';
	import { toast } from '#lib/stores/toast';
	import { validateFieldValue } from '#lib/utils/validation';
	import { createBudgetCategorySchema } from '#lib/modules/financial/validator';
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
		flowTypeInput = activeTab === 'INCOME' ? 'INCOME' : 'EXPENSE';
		categoryTypeInput = 'MANDATORY';
		incomeTypeInput = 'FIXED';
		iconNameInput = flowTypeInput === 'INCOME' ? 'payments' : 'shopping_bag';
		colorHexInput = flowTypeInput === 'INCOME' ? '#6FCF97' : '#C9A96A';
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
		nameErrorMessage = validateFieldValue(createBudgetCategorySchema, 'name', nameInput);
	}
</script>

<div class="space-y-6">
	<!-- Header -->
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-2 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Kelola Kategori Keuangan
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Atur kategori pemasukan dan pos pengeluaran untuk pengelompokan transaksi & anggaran
				bulanan.
			</p>
		</div>
		<div class="flex items-center gap-2">
			<Button
				variant="primary"
				onclick={openCreateModal}
				className="text-xs py-2.5 gap-1.5 shadow-xs"
			>
				<Icon name="add" size={16} />
				<span>Tambah Kategori</span>
			</Button>
		</div>
	</div>

	<!-- Server Message Alerts -->
	{#if form?.errorMessage}
		<div
			class="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-400"
		>
			<Icon name="error" size={16} />
			<span>{form.errorMessage}</span>
		</div>
	{/if}
	{#if form?.success && form?.message}
		<div
			class="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-xs text-emerald-400"
		>
			<Icon name="check_circle" size={16} />
			<span>{form.message}</span>
		</div>
	{/if}

	<!-- Tab Filter (Semua, Pengeluaran, Pemasukan) -->
	<div class="flex items-center gap-2 overflow-x-auto border-b border-white/[0.08] pb-3">
		<button
			type="button"
			onclick={() => (activeTab = 'ALL')}
			class="flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors {activeTab ===
			'ALL'
				? 'border border-[#C9A96A]/30 bg-[#C9A96A]/20 text-[#DFC18A]'
				: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
		>
			<Icon name="category" size={16} />
			<span>Semua Kategori ({data.categories.length})</span>
		</button>

		<button
			type="button"
			onclick={() => (activeTab = 'EXPENSE')}
			class="flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors {activeTab ===
			'EXPENSE'
				? 'border border-rose-500/30 bg-rose-500/20 text-rose-400'
				: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
		>
			<Icon name="arrow_upward" size={16} />
			<span>Pengeluaran ({data.expenseCount})</span>
		</button>

		<button
			type="button"
			onclick={() => (activeTab = 'INCOME')}
			class="flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors {activeTab ===
			'INCOME'
				? 'border border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
				: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
		>
			<Icon name="arrow_downward" size={16} />
			<span>Pemasukan ({data.incomeCount})</span>
		</button>
	</div>

	<!-- Categories Grid Cards -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
		{#each filteredCategories as category (category.id)}
			<Card
				isHoverable={true}
				className="p-4 bg-[#141419] border border-white/10 hover:border-white/20 transition-all rounded-2xl flex flex-col justify-between"
			>
				<div>
					<!-- Icon & Type Badge Header -->
					<div class="mb-3 flex items-center justify-between">
						<div
							class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs"
							style="background-color: {category.colorHex}22; color: {category.colorHex}; border: 1px solid {category.colorHex}40;"
						>
							<Icon name={category.iconName} size={22} />
						</div>

						<div class="flex items-center gap-1.5">
							{#if category.flowType === 'INCOME'}
								<span
									class="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400"
								>
									Pemasukan
								</span>
							{:else}
								<span
									class="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-400"
								>
									Pengeluaran
								</span>
							{/if}
						</div>
					</div>

					<!-- Category Name & Subtype Info -->
					<h3
						class="truncate text-base leading-tight font-semibold text-[#F2F0EA]"
						title={category.name}
					>
						{category.name}
					</h3>

					<p class="mt-1 flex items-center gap-1.5 text-xs text-[#8E8B96]">
						{#if category.flowType === 'INCOME'}
							<span>
								{category.incomeType === 'FIXED' ? 'Pemasukan Tetap (Gaji)' : 'Pemasukan Variabel'}
							</span>
						{:else}
							<span>
								{category.categoryType === 'MANDATORY'
									? 'Pos Wajib (Bulanan)'
									: 'Pos Opsional (Bulanan)'}
							</span>
						{/if}
					</p>
				</div>

				<!-- Action Buttons -->
				<div class="mt-4 flex items-center justify-end gap-2 border-t border-white/[0.07] pt-3">
					<button
						type="button"
						onclick={() => openEditModal(category)}
						class="flex cursor-pointer items-center gap-1 rounded-lg p-2 text-xs font-medium text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#DFC18A]"
						title="Edit Kategori"
					>
						<Icon name="edit" size={16} />
						<span>Edit</span>
					</button>

					<button
						type="button"
						onclick={() => openDeleteConfirm(category)}
						class="flex cursor-pointer items-center gap-1 rounded-lg p-2 text-xs font-medium text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-rose-400"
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
			return async ({ result, update }) => {
				await update();
				isSubmitting = false;
				if (result.type === 'success') {
					toast.success(
						editingCategoryId
							? 'Kategori berhasil diperbarui.'
							: 'Kategori baru berhasil ditambahkan.',
						'Kategori Tersimpan'
					);
					isAddEditModalOpen = false;
					editingCategoryId = null;
				} else if (result.type === 'failure') {
					const failureData = result.data as { errorMessage?: string } | undefined;
					toast.error(failureData?.errorMessage || 'Gagal menyimpan kategori.', 'Operasi Gagal');
				}
			};
		}}
		class="space-y-4"
	>
		{#if editingCategoryId}
			<input type="hidden" name="id" value={editingCategoryId} />
		{/if}

		<!-- Tipe Arus Kas (Pemasukan vs Pengeluaran) -->
		<FormField label="Tipe Arus Kas" htmlFor="cat-flow-type" required={true}>
			<div class="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#17171C] p-1">
				<button
					type="button"
					onclick={() => (flowTypeInput = 'EXPENSE')}
					class="flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all {flowTypeInput ===
					'EXPENSE'
						? 'border border-rose-500/30 bg-rose-500/20 text-rose-400'
						: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
				>
					<Icon name="arrow_upward" size={16} />
					<span>Pengeluaran</span>
				</button>

				<button
					type="button"
					onclick={() => (flowTypeInput = 'INCOME')}
					class="flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all {flowTypeInput ===
					'INCOME'
						? 'border border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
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
				placeholder={flowTypeInput === 'INCOME'
					? 'mis. Gaji, Bonus, Freelance'
					: 'mis. Makanan, Transport, Belanja'}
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
					class="w-full cursor-pointer rounded-xl border border-white/10 bg-[#17171C] px-4 py-2.5 text-xs text-[#F2F0EA] outline-none focus:border-[#C9A96A]"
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
					class="w-full cursor-pointer rounded-xl border border-white/10 bg-[#17171C] px-4 py-2.5 text-xs text-[#F2F0EA] outline-none focus:border-[#C9A96A]"
				>
					<option value="FIXED">Pemasukan Tetap (Gaji Pokok / Rutin)</option>
					<option value="VARIABLE">Pemasukan Variabel (Proyek, Dividen, Jastip)</option>
				</select>
			</FormField>
		{/if}

		<!-- Visual Icon Selector -->
		<FormField label="Pilih Ikon" htmlFor="cat-icon">
			<div
				class="grid max-h-36 grid-cols-8 gap-2 overflow-y-auto rounded-xl border border-white/10 bg-[#17171C] p-2"
			>
				{#each presetIcons as iconItem}
					<button
						type="button"
						onclick={() => (iconNameInput = iconItem)}
						class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-all {iconNameInput ===
						iconItem
							? 'bg-[#C9A96A] font-bold text-[#14110A] shadow-xs'
							: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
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
			<div
				class="flex items-center gap-2 overflow-x-auto rounded-xl border border-white/10 bg-[#17171C] p-2"
			>
				{#each presetColors as colorItem}
					<button
						type="button"
						onclick={() => (colorHexInput = colorItem)}
						class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-transform {colorHexInput ===
						colorItem
							? 'scale-110 ring-2 ring-white'
							: 'opacity-80 hover:scale-105 hover:opacity-100'}"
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
		<p class="text-sm leading-relaxed text-[#8E8B96]">
			Apakah Anda yakin ingin menghapus kategori <b class="text-[#F2F0EA]">
				{deletingCategory?.name}
			</b>?
		</p>
		<p
			class="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-400/90"
		>
			Perhatian: Kategori dilarang dihapus jika masih memiliki relasi transaksi mutasi atau alokasi
			pos anggaran aktif.
		</p>

		<form
			id="delete-category-form"
			method="POST"
			action="?/delete"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Kategori berhasil dihapus.', 'Kategori Dihapus');
						isDeleteModalOpen = false;
						deletingCategory = null;
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal menghapus kategori.',
							'Penghapusan Gagal'
						);
					}
				};
			}}
		>
			<input type="hidden" name="id" value={deletingCategory?.id} />
		</form>
	</div>
</ModalDialog>
