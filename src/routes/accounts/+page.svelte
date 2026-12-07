<script lang="ts">
	import { enhance } from '$app/forms';
	import { Badge, Button, Card, CurrencyInput, Icon, Input, Select } from '#lib/components/atoms';
	import { EmptyStateAlert, FormField, ModalDialog } from '#lib/components/molecules';
	import { toast } from '#lib/stores/toast';
	import { validateFieldValue } from '#lib/utils/validation';
	import { createAccountSchema, updateAccountSchema } from '#lib/modules/financial/validator';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	let isCreateModalOpen = $state(false);
	let isEditModalOpen = $state(false);
	let isDeleteModalOpen = $state(false);
	let isSubmitting = $state(false);

	// Create Form State
	let accountName = $state('');
	let accountType = $state<'CASH' | 'REGULAR' | 'SAVINGS' | 'INVESTMENT'>('REGULAR');
	let initialBalance = $state('');
	let accountNumber = $state('');
	let interestRatePa = $state('2.5');
	let interestCategoryId = $state('');

	// Edit Form State
	let editingAccountId = $state('');
	let editAccountName = $state('');
	let editAccountType = $state<'CASH' | 'REGULAR' | 'SAVINGS' | 'INVESTMENT'>('REGULAR');
	let editBalance = $state('');
	let editAccountNumber = $state('');
	let editInterestRatePa = $state('');
	let editInterestCategoryId = $state('');

	// Delete Target State
	let targetAccountToDelete = $state<(typeof data.financialAccounts)[number] | null>(null);

	// Realtime instant validation errors
	let nameError = $state('');
	let balanceError = $state('');
	let editNameError = $state('');
	let editBalanceError = $state('');

	function validateNameRealtime(): void {
		nameError = validateFieldValue(createAccountSchema, 'name', accountName);
	}

	function validateBalanceRealtime(): void {
		balanceError = validateFieldValue(createAccountSchema, 'balance', initialBalance);
	}

	function validateEditNameRealtime(): void {
		editNameError = validateFieldValue(updateAccountSchema, 'name', editAccountName);
	}

	function validateEditBalanceRealtime(): void {
		editBalanceError = validateFieldValue(updateAccountSchema, 'balance', editBalance);
	}

	function openEditModal(accountItem: (typeof data.financialAccounts)[number]): void {
		editingAccountId = accountItem.id;
		editAccountName = accountItem.name;
		editAccountType = accountItem.type;
		editBalance = String(accountItem.balance);
		editAccountNumber = accountItem.accountNumber ?? '';
		editInterestRatePa =
			accountItem.interestRatePa !== null && accountItem.interestRatePa !== undefined
				? String(accountItem.interestRatePa)
				: '';
		editInterestCategoryId = accountItem.interestCategoryId ?? '';
		editNameError = '';
		editBalanceError = '';
		isEditModalOpen = true;
	}

	const incomeCategorySelectOptions = $derived([
		{ value: '', label: 'Otomatis: Bunga Tabungan' },
		...(data.incomeCategories || []).map((categoryItem) => ({
			value: categoryItem.id,
			label: categoryItem.name
		}))
	]);

	function openDeleteModal(accountItem: (typeof data.financialAccounts)[number]): void {
		targetAccountToDelete = accountItem;
		isDeleteModalOpen = true;
	}

	function formatRupiah(numericAmount: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}).format(numericAmount);
	}

	const accountTypeConfig = {
		CASH: { label: 'Dompet Tunai', icon: 'payments', badge: 'gray' as const },
		REGULAR: {
			label: 'Rekening Operasional',
			icon: 'account_balance_wallet',
			badge: 'gold' as const
		},
		SAVINGS: { label: 'Rekening Tabungan', icon: 'savings', badge: 'income' as const },
		INVESTMENT: { label: 'Investasi & Aset', icon: 'trending_up', badge: 'gold' as const }
	};
</script>

<div class="space-y-6">
	<!-- Header -->
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-2 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Daftar Rekening & Kas
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Kelola rekening operasional harian, tabungan dana darurat berbunga, serta kas tunai.
			</p>
		</div>
		<Button variant="primary" onclick={() => (isCreateModalOpen = true)} className="text-xs py-2.5">
			<Icon name="add" size={16} />
			<span>Tambah Rekening Baru</span>
		</Button>
	</div>

	<!-- Server Message Alerts -->
	{#if form?.errorMessage}
		<div
			class="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-300"
		>
			<Icon name="error" size={18} className="text-red-400" />
			<span>{form.errorMessage}</span>
		</div>
	{/if}

	<!-- Total Balance Hero Banner -->
	<Card className="p-6 bg-gradient-to-r from-[#15151A] via-[#1B1B21] to-[#15151A]">
		<div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
			<div>
				<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
					Total Saldo Terkonsolidasi
				</span>
				<div class="money mt-1 font-display text-3xl font-semibold text-[#DFC18A] sm:text-4xl">
					{formatRupiah(data.totalBalance)}
				</div>
			</div>
			<div class="flex items-center gap-2 text-xs text-[#8E8B96]">
				<Icon name="account_balance" size={18} className="text-[#C9A96A]" />
				<span>{data.financialAccounts.length} Rekening Aktif</span>
			</div>
		</div>
	</Card>

	<!-- Accounts Grid -->
	{#if data.financialAccounts.length === 0}
		<EmptyStateAlert
			title="Belum Ada Rekening"
			description="Tambahkan rekening operasional atau dompet tunai pertama Anda untuk mulai mencatat keuangan."
			icon="account_balance_wallet"
		>
			{#snippet actionSnippet()}
				<Button variant="primary" onclick={() => (isCreateModalOpen = true)}>
					<Icon name="add" size={16} />
					<span>Buat Rekening</span>
				</Button>
			{/snippet}
		</EmptyStateAlert>
	{:else}
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
			{#each data.financialAccounts as accountItem (accountItem.id)}
				{@const config = accountTypeConfig[accountItem.type]}
				<Card isHoverable={true} className="p-5 flex flex-col justify-between">
					<div>
						<div class="mb-4 flex items-start justify-between gap-3">
							<div>
								<h3 class="text-base font-semibold text-[#F2F0EA]">{accountItem.name}</h3>
								<div class="mt-0.5 text-xs text-[#8E8B96]">
									{config.label}
									{#if accountItem.accountNumber}
										• {accountItem.accountNumber}
									{/if}
								</div>
							</div>
							<div
								class="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-[#C9A96A]"
							>
								<Icon name={config.icon} size={22} />
							</div>
						</div>

						<div class="my-4">
							<span class="text-[11px] font-semibold tracking-wider text-[#5E5B66] uppercase">
								Saldo Tersedia
							</span>
							<div class="money mt-1 font-display text-2xl font-semibold text-[#F2F0EA]">
								{formatRupiah(accountItem.balance)}
							</div>
						</div>
					</div>

					<div class="flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs">
						{#if accountItem.type === 'SAVINGS' && accountItem.interestRatePa}
							<span class="flex items-center gap-1 font-medium text-emerald-400">
								<Icon name="percent" size={13} />
								<span>Bunga {accountItem.interestRatePa}% p.a.</span>
							</span>
						{:else}
							<span class="text-[#5E5B66]">ID: {accountItem.id.slice(0, 10)}</span>
						{/if}

						<div class="flex items-center gap-1">
							<button
								type="button"
								onclick={() => openEditModal(accountItem)}
								class="rounded-lg p-1.5 text-[#8E8B96] transition-colors hover:bg-white/10 hover:text-[#DFC18A]"
								title="Edit Rekening"
							>
								<Icon name="edit" size={16} />
							</button>
							<button
								type="button"
								onclick={() => openDeleteModal(accountItem)}
								class="rounded-lg p-1.5 text-[#5E5B66] transition-colors hover:bg-red-500/10 hover:text-red-400"
								title="Hapus Rekening"
							>
								<Icon name="delete_outline" size={17} />
							</button>
						</div>
					</div>
				</Card>
			{/each}
		</div>
	{/if}

	<!-- Create Account Modal with Instant Validation -->
	<ModalDialog
		isOpen={isCreateModalOpen}
		title="Tambah Rekening Baru"
		onclose={() => (isCreateModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isCreateModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="create-account-form"
				variant="primary"
				disabled={isSubmitting || !!nameError || !!balanceError}
				isLoading={isSubmitting}
				loadingText="Menyimpan..."
			>
				<Icon name="check" size={16} />
				<span>Simpan Rekening</span>
			</Button>
		{/snippet}

		<form
			id="create-account-form"
			method="POST"
			action="?/createAccount"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Rekening berhasil disimpan.', 'Rekening Dibuat');
						isCreateModalOpen = false;
						accountName = '';
						initialBalance = '';
						accountNumber = '';
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(failureData?.errorMessage || 'Gagal menyimpan rekening.', 'Operasi Gagal');
					}
				};
			}}
			class="space-y-4"
		>
			<FormField label="Nama Rekening" htmlFor="new-account-name" required={true}>
				<Input
					id="new-account-name"
					name="name"
					type="text"
					placeholder="mis. BCA Operasional, Tabungan Jenius"
					bind:value={accountName}
					required={true}
					errorMessage={nameError}
					oninput={validateNameRealtime}
					onblur={validateNameRealtime}
				/>
			</FormField>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Tipe Rekening" htmlFor="new-account-type" required={true}>
					<Select
						id="new-account-type"
						name="type"
						bind:value={accountType}
						options={[
							{ value: 'REGULAR', label: 'Operasional / Bank' },
							{ value: 'SAVINGS', label: 'Tabungan (Berbunga)' },
							{ value: 'INVESTMENT', label: 'Investasi / Aset' },
							{ value: 'CASH', label: 'Dompet Tunai' }
						]}
					/>
				</FormField>

				<FormField label="Saldo Awal" htmlFor="new-account-balance" required={true}>
					<CurrencyInput
						id="new-account-balance"
						name="balance"
						placeholder="0"
						bind:value={initialBalance}
						required={true}
						errorMessage={balanceError}
						oninput={validateBalanceRealtime}
						onblur={validateBalanceRealtime}
					/>
				</FormField>
			</div>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Nomor Rekening (Opsional)" htmlFor="new-account-number">
					<Input
						id="new-account-number"
						name="accountNumber"
						type="text"
						placeholder="mis. 1234567890"
						bind:value={accountNumber}
					/>
				</FormField>

				{#if accountType === 'SAVINGS'}
					<FormField label="Suku Bunga (% p.a.)" htmlFor="new-account-rate">
						<Input
							id="new-account-rate"
							name="interestRatePa"
							type="number"
							step="any"
							placeholder="2.5"
							bind:value={interestRatePa}
						/>
					</FormField>

					<div class="sm:col-span-2">
						<FormField label="Pos Kategori Bunga (Opsional)" htmlFor="new-account-interest-cat">
							<Select
								id="new-account-interest-cat"
								name="interestCategoryId"
								bind:value={interestCategoryId}
								options={incomeCategorySelectOptions}
							/>
						</FormField>
					</div>
				{/if}
			</div>
		</form>
	</ModalDialog>

	<!-- Edit Account Modal -->
	<ModalDialog
		isOpen={isEditModalOpen}
		title="Ubah Data Rekening"
		onclose={() => (isEditModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isEditModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="edit-account-form"
				variant="primary"
				disabled={isSubmitting || !!editNameError || !!editBalanceError}
				isLoading={isSubmitting}
				loadingText="Menyimpan..."
			>
				<Icon name="check" size={16} />
				<span>Perbarui Rekening</span>
			</Button>
		{/snippet}

		<form
			id="edit-account-form"
			method="POST"
			action="?/updateAccount"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Data rekening berhasil diperbarui.', 'Rekening Diperbarui');
						isEditModalOpen = false;
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal memperbarui rekening.',
							'Pembaruan Gagal'
						);
					}
				};
			}}
			class="space-y-4"
		>
			<input type="hidden" name="accountId" value={editingAccountId} />

			<FormField label="Nama Rekening" htmlFor="edit-account-name" required={true}>
				<Input
					id="edit-account-name"
					name="name"
					type="text"
					placeholder="mis. BCA Operasional, Tabungan Jenius"
					bind:value={editAccountName}
					required={true}
					errorMessage={editNameError}
					oninput={validateEditNameRealtime}
					onblur={validateEditNameRealtime}
				/>
			</FormField>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Tipe Rekening" htmlFor="edit-account-type" required={true}>
					<Select
						id="edit-account-type"
						name="type"
						bind:value={editAccountType}
						options={[
							{ value: 'REGULAR', label: 'Operasional / Bank' },
							{ value: 'SAVINGS', label: 'Tabungan (Berbunga)' },
							{ value: 'INVESTMENT', label: 'Investasi / Aset' },
							{ value: 'CASH', label: 'Dompet Tunai' }
						]}
					/>
				</FormField>

				<FormField label="Saldo Saat Ini" htmlFor="edit-account-balance" required={true}>
					<CurrencyInput
						id="edit-account-balance"
						name="balance"
						placeholder="0"
						bind:value={editBalance}
						required={true}
						errorMessage={editBalanceError}
						oninput={validateEditBalanceRealtime}
						onblur={validateEditBalanceRealtime}
					/>
				</FormField>
			</div>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Nomor Rekening (Opsional)" htmlFor="edit-account-number">
					<Input
						id="edit-account-number"
						name="accountNumber"
						type="text"
						placeholder="mis. 1234567890"
						bind:value={editAccountNumber}
					/>
				</FormField>

				{#if editAccountType === 'SAVINGS'}
					<FormField label="Suku Bunga (% p.a.)" htmlFor="edit-account-rate">
						<Input
							id="edit-account-rate"
							name="interestRatePa"
							type="number"
							step="any"
							placeholder="2.5"
							bind:value={editInterestRatePa}
						/>
					</FormField>

					<div class="sm:col-span-2">
						<FormField label="Pos Kategori Bunga (Opsional)" htmlFor="edit-account-interest-cat">
							<Select
								id="edit-account-interest-cat"
								name="interestCategoryId"
								bind:value={editInterestCategoryId}
								options={incomeCategorySelectOptions}
							/>
						</FormField>
					</div>
				{/if}
			</div>
		</form>
	</ModalDialog>

	<!-- Delete Account Confirmation Modal -->
	<ModalDialog
		isOpen={isDeleteModalOpen}
		title="Hapus Rekening?"
		onclose={() => (isDeleteModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isDeleteModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="delete-account-form"
				variant="danger"
				isLoading={isSubmitting}
				loadingText="Menghapus..."
			>
				<Icon name="delete" size={16} />
				<span>Ya, Hapus Rekening</span>
			</Button>
		{/snippet}

		<form
			id="delete-account-form"
			method="POST"
			action="?/deleteAccount"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Rekening berhasil dihapus.', 'Rekening Dihapus');
						isDeleteModalOpen = false;
						targetAccountToDelete = null;
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal menghapus rekening.',
							'Penghapusan Gagal'
						);
					}
				};
			}}
			class="space-y-3"
		>
			<input type="hidden" name="accountId" value={targetAccountToDelete?.id || ''} />

			<div class="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
				<Icon name="warning" size={20} className="text-red-400 shrink-0 mt-0.5" />
				<div class="space-y-1 text-xs text-[#EAE6DF]">
					<p class="font-medium text-red-200">
						Anda akan menghapus rekening <strong class="text-white">
							{targetAccountToDelete?.name}
						</strong>.
					</p>
					<p class="text-[#8E8B96]">
						Saldo saat ini: <strong class="money text-[#DFC18A]">
							{formatRupiah(targetAccountToDelete?.balance ?? 0)}
						</strong>. Penghapusan akan ditolak oleh sistem jika rekening ini sudah memiliki catatan
						riwayat transaksi.
					</p>
				</div>
			</div>
		</form>
	</ModalDialog>
</div>
