<script lang="ts">
	import { enhance } from '$app/forms';
	import { Badge, Button, Card, Icon, Input, Select } from '#lib/components/atoms';
	import { EmptyStateAlert, FormField, ModalDialog } from '#lib/components/molecules';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	let isCreateModalOpen = $state(false);
	let isSubmitting = $state(false);

	// Form State
	let accountName = $state('');
	let accountType = $state<'CASH' | 'REGULAR' | 'SAVINGS'>('REGULAR');
	let initialBalance = $state('');
	let accountNumber = $state('');
	let interestRatePa = $state('2.5');

	// Realtime instant validation errors
	let nameError = $state('');
	let balanceError = $state('');

	function validateNameRealtime(): void {
		if (!accountName.trim()) {
			nameError = 'Nama rekening wajib diisi.';
		} else if (accountName.trim().length < 2) {
			nameError = 'Nama rekening minimal 2 karakter.';
		} else {
			nameError = '';
		}
	}

	function validateBalanceRealtime(): void {
		const numericValue = parseFloat(initialBalance);
		if (initialBalance !== '' && (isNaN(numericValue) || numericValue < 0)) {
			balanceError = 'Saldo awal tidak boleh negatif.';
		} else {
			balanceError = '';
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

	const accountTypeConfig = {
		CASH: { label: 'Dompet Tunai', icon: 'payments', badge: 'gray' as const },
		REGULAR: {
			label: 'Rekening Operasional',
			icon: 'account_balance_wallet',
			badge: 'gold' as const
		},
		SAVINGS: { label: 'Rekening Tabungan', icon: 'savings', badge: 'income' as const }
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

						<form
							method="POST"
							action="?/deleteAccount"
							use:enhance={() => {
								return async ({ update }) => {
									await update();
								};
							}}
						>
							<input type="hidden" name="accountId" value={accountItem.id} />
							<button
								type="submit"
								class="rounded-lg p-1.5 text-[#5E5B66] transition-colors hover:bg-red-500/10 hover:text-red-400"
								title="Hapus Rekening"
							>
								<Icon name="delete_outline" size={17} />
							</button>
						</form>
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
				return async ({ update }) => {
					await update();
					isSubmitting = false;
					isCreateModalOpen = false;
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
							{ value: 'CASH', label: 'Dompet Tunai' }
						]}
					/>
				</FormField>

				<FormField label="Saldo Awal (Rp)" htmlFor="new-account-balance" required={true}>
					<Input
						id="new-account-balance"
						name="balance"
						type="number"
						step="1000"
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
							step="0.1"
							placeholder="2.5"
							bind:value={interestRatePa}
						/>
					</FormField>
				{/if}
			</div>
		</form>
	</ModalDialog>
</div>
