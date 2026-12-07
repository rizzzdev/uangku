<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button, CurrencyInput, Icon, Input, Select, type SelectOptionItem } from '../atoms';
	import { FormField, ModalDialog } from '../molecules';
	import { toast } from '#lib/stores/toast';
	import { validateFieldValue } from '#lib/utils/validation';
	import { createTransactionSchema } from '#lib/modules/financial/validator';
	import { parseNaturalTransactionInput } from '#lib/modules/financial/nl-parser-helper';
	import type { TransactionItemView } from './organisms.types';

	export interface TransactionCategoryOptionItem extends SelectOptionItem {
		flowType?: 'INCOME' | 'EXPENSE';
	}

	type ModalTransactionType =
		| 'EXPENSE'
		| 'INCOME'
		| 'TRANSFER'
		| 'DEBT_PAYMENT'
		| 'RECEIVABLE_DISBURSEMENT'
		| 'RECEIVABLE_PAYMENT';

	interface QuickTransactionModalProperties {
		isOpen: boolean;
		accountOptions: SelectOptionItem[];
		categoryOptions: TransactionCategoryOptionItem[];
		debtOptions?: SelectOptionItem[];
		receivableOptions?: SelectOptionItem[];
		editTransaction?: TransactionItemView | null;
		onclose: () => void;
	}

	let {
		isOpen,
		accountOptions,
		categoryOptions,
		debtOptions = [],
		receivableOptions = [],
		editTransaction = null,
		onclose
	}: QuickTransactionModalProperties = $props();

	let transactionType = $state<ModalTransactionType>('EXPENSE');
	let amountInput = $state('');
	let accountIdInput = $state('');
	let toAccountIdInput = $state('');
	let categoryIdInput = $state('');
	let debtRecordIdInput = $state('');
	let borrowerNameInput = $state('');
	let dueDateInput = $state('');
	let descriptionInput = $state('');
	let transactionDateInput = $state(new Date().toISOString().slice(0, 10));
	let quickNlText = $state('');
	let quickNlHints = $state<string[]>([]);
	let selectedReceiptFile = $state<File | null>(null);
	let isScanningReceipt = $state(false);

	function applyNaturalLanguageInput(): void {
		if (!quickNlText.trim()) return;
		const parsed = parseNaturalTransactionInput(quickNlText, {
			accounts: accountOptions.map((opt) => ({
				id: opt.value,
				name: opt.label,
				type: 'REGULAR',
				balance: 0,
				createdAt: new Date(),
				updatedAt: new Date()
			})),
			categories: categoryOptions.map((opt) => ({
				id: opt.value,
				name: opt.label,
				flowType: opt.flowType ?? 'EXPENSE',
				categoryType: 'MANDATORY',
				iconName: 'category',
				colorHex: '#C9A96A',
				createdAt: new Date(),
				updatedAt: new Date()
			}))
		});

		if (parsed.type === 'INCOME' || parsed.type === 'EXPENSE' || parsed.type === 'TRANSFER') {
			transactionType = parsed.type;
		}
		if (parsed.amount !== null) amountInput = String(parsed.amount);
		if (parsed.accountId) accountIdInput = parsed.accountId;
		if (parsed.categoryId) categoryIdInput = parsed.categoryId;
		if (parsed.description) descriptionInput = parsed.description;
		if (parsed.transactionDate) transactionDateInput = parsed.transactionDate;
		quickNlHints = parsed.matchedHints;
	}

	async function handleScanReceiptOcr(): Promise<void> {
		if (!selectedReceiptFile) return;
		isScanningReceipt = true;
		try {
			const formData = new FormData();
			formData.append('receipt', selectedReceiptFile);
			const resp = await fetch('/api/ocr/receipt', { method: 'POST', body: formData });
			if (resp.ok) {
				const data = (await resp.json()) as {
					extraction: {
						amount: number | null;
						date: string | null;
						merchantName: string | null;
						confidenceNote: string;
					};
				};
				const ext = data.extraction;
				if (ext.amount) amountInput = String(ext.amount);
				if (ext.date) transactionDateInput = ext.date;
				if (ext.merchantName && !descriptionInput) descriptionInput = ext.merchantName;
				toast.success(ext.confidenceNote, 'Scan Struk Lokal');
			} else {
				toast.error('Gagal memproses scan struk.', 'OCR Gagal');
			}
		} catch {
			toast.error('Terjadi kesalahan saat memindai struk.', 'OCR Gagal');
		} finally {
			isScanningReceipt = false;
		}
	}

	// Filtered categories according to active transaction type
	const expenseCategories = $derived(
		categoryOptions.filter((cat) => cat.flowType === 'EXPENSE' || !cat.flowType)
	);
	const incomeCategories = $derived(categoryOptions.filter((cat) => cat.flowType === 'INCOME'));

	// Auto-populate when modal opens or editTransaction changes
	$effect(() => {
		if (isOpen) {
			if (editTransaction) {
				transactionType = editTransaction.type;
				amountInput = String(editTransaction.amount);
				descriptionInput = editTransaction.description;
				transactionDateInput = editTransaction.transactionDate.slice(0, 10);
				accountIdInput = editTransaction.accountId || (accountOptions[0]?.value ?? '');
				toAccountIdInput = editTransaction.toAccountId || (accountOptions[1]?.value ?? '');
				categoryIdInput = editTransaction.categoryId || '';
				debtRecordIdInput =
					editTransaction.debtRecordId ||
					(editTransaction.type === 'RECEIVABLE_PAYMENT'
						? (receivableOptions[0]?.value ?? '')
						: (debtOptions[0]?.value ?? ''));
				borrowerNameInput = '';
				dueDateInput = '';
			} else {
				transactionType = 'EXPENSE';
				amountInput = '';
				descriptionInput = '';
				transactionDateInput = new Date().toISOString().slice(0, 10);
				accountIdInput = accountOptions[0]?.value ?? '';
				toAccountIdInput = accountOptions[1]?.value ?? '';
				categoryIdInput = '';
				debtRecordIdInput = debtOptions[0]?.value ?? '';
				borrowerNameInput = '';
				dueDateInput = '';
			}
			amountErrorMessage = '';
			descriptionErrorMessage = '';
			transferErrorMessage = '';
			borrowerErrorMessage = '';
		}
	});

	$effect(() => {
		if (!editTransaction) {
			if (transactionType === 'EXPENSE') {
				if (
					expenseCategories.length > 0 &&
					!expenseCategories.some((cat) => cat.value === categoryIdInput)
				) {
					categoryIdInput = expenseCategories[0].value;
				}
			} else if (transactionType === 'INCOME') {
				if (
					incomeCategories.length > 0 &&
					!incomeCategories.some((cat) => cat.value === categoryIdInput)
				) {
					categoryIdInput = incomeCategories[0].value;
				}
			} else if (transactionType === 'DEBT_PAYMENT') {
				if (debtOptions.length > 0 && !debtOptions.some((d) => d.value === debtRecordIdInput)) {
					debtRecordIdInput = debtOptions[0].value;
				} else if (debtOptions.length === 0) {
					debtRecordIdInput = '';
				}
			} else if (transactionType === 'RECEIVABLE_PAYMENT') {
				if (
					receivableOptions.length > 0 &&
					!receivableOptions.some((r) => r.value === debtRecordIdInput)
				) {
					debtRecordIdInput = receivableOptions[0].value;
				} else if (receivableOptions.length === 0) {
					debtRecordIdInput = '';
				}
			}
		}
	});

	// Client-side Instant Validation State
	let amountErrorMessage = $state('');
	let descriptionErrorMessage = $state('');
	let transferErrorMessage = $state('');
	let borrowerErrorMessage = $state('');
	let isSubmitting = $state(false);

	function validateAmountRealtime(): void {
		amountErrorMessage = validateFieldValue(createTransactionSchema, 'amount', amountInput);
	}

	function validateDescriptionRealtime(): void {
		descriptionErrorMessage = validateFieldValue(
			createTransactionSchema,
			'description',
			descriptionInput
		);
	}

	function validateBorrowerRealtime(): void {
		if (transactionType === 'RECEIVABLE_DISBURSEMENT' && !editTransaction?.debtRecordId) {
			if (!borrowerNameInput.trim() || borrowerNameInput.trim().length < 2) {
				borrowerErrorMessage = 'Nama peminjam minimal 2 karakter.';
				return;
			}
		}
		borrowerErrorMessage = '';
	}

	function validateTransferAccounts(): void {
		if (transactionType === 'TRANSFER' && accountIdInput === toAccountIdInput) {
			transferErrorMessage = 'Rekening asal dan tujuan tidak boleh sama.';
		} else {
			transferErrorMessage = '';
		}
	}

	function handleTypeChange(newType: ModalTransactionType): void {
		transactionType = newType;
		transferErrorMessage = '';
		borrowerErrorMessage = '';
		if (newType === 'DEBT_PAYMENT') {
			debtRecordIdInput = debtOptions[0]?.value ?? '';
		} else if (newType === 'RECEIVABLE_PAYMENT') {
			debtRecordIdInput = receivableOptions[0]?.value ?? '';
		} else if (newType === 'RECEIVABLE_DISBURSEMENT' && !editTransaction) {
			debtRecordIdInput = '';
		}
		validateTransferAccounts();
	}

	const isMissingRequiredDebtSelection = $derived(
		(transactionType === 'DEBT_PAYMENT' && debtOptions.length === 0) ||
			(transactionType === 'RECEIVABLE_PAYMENT' && receivableOptions.length === 0)
	);
</script>

<ModalDialog
	{isOpen}
	title={editTransaction ? 'Edit Transaksi' : 'Tambah Transaksi Cepat'}
	{onclose}
>
	{#snippet footer()}
		<Button variant="ghost" onclick={onclose}>Batal</Button>
		<Button
			type="submit"
			form="quick-transaction-form"
			variant="primary"
			disabled={isSubmitting ||
				!!amountErrorMessage ||
				!!descriptionErrorMessage ||
				!!transferErrorMessage ||
				!!borrowerErrorMessage ||
				isMissingRequiredDebtSelection}
			isLoading={isSubmitting}
			loadingText="Menyimpan..."
		>
			<Icon name="check" size={16} />
			<span>{editTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}</span>
		</Button>
	{/snippet}

	<div class="space-y-4">
		<!-- Type Selector (6 Types: Pengeluaran, Pemasukan, Transfer, Bayar Utang, Beri Piutang, Terima Piutang) -->
		<div
			class="grid shrink-0 grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#17171C] p-1 sm:grid-cols-3"
		>
			<button
				type="button"
				onclick={() => handleTypeChange('EXPENSE')}
				class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold transition-all {transactionType ===
				'EXPENSE'
					? 'border border-rose-500/30 bg-rose-500/20 text-rose-400 shadow-xs'
					: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
			>
				<Icon name="arrow_upward" size={15} />
				<span class="whitespace-nowrap">Pengeluaran</span>
			</button>

			<button
				type="button"
				onclick={() => handleTypeChange('INCOME')}
				class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold transition-all {transactionType ===
				'INCOME'
					? 'border border-emerald-500/30 bg-emerald-500/20 text-emerald-400 shadow-xs'
					: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
			>
				<Icon name="arrow_downward" size={15} />
				<span class="whitespace-nowrap">Pemasukan</span>
			</button>

			<button
				type="button"
				onclick={() => handleTypeChange('TRANSFER')}
				class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold transition-all {transactionType ===
				'TRANSFER'
					? 'border border-[#C9A96A]/30 bg-[#C9A96A]/20 text-[#DFC18A] shadow-xs'
					: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
			>
				<Icon name="swap_horiz" size={15} />
				<span class="whitespace-nowrap">Transfer</span>
			</button>

			<button
				type="button"
				onclick={() => handleTypeChange('DEBT_PAYMENT')}
				class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold transition-all {transactionType ===
				'DEBT_PAYMENT'
					? 'border border-amber-500/30 bg-amber-500/20 text-amber-400 shadow-xs'
					: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
			>
				<Icon name="payments" size={15} />
				<span class="whitespace-nowrap">Bayar Utang</span>
			</button>

			<button
				type="button"
				onclick={() => handleTypeChange('RECEIVABLE_DISBURSEMENT')}
				class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold transition-all {transactionType ===
				'RECEIVABLE_DISBURSEMENT'
					? 'border border-sky-500/30 bg-sky-500/20 text-sky-400 shadow-xs'
					: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
			>
				<Icon name="call_made" size={15} />
				<span class="whitespace-nowrap">Beri Piutang</span>
			</button>

			<button
				type="button"
				onclick={() => handleTypeChange('RECEIVABLE_PAYMENT')}
				class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold transition-all {transactionType ===
				'RECEIVABLE_PAYMENT'
					? 'border border-teal-500/30 bg-teal-500/20 text-teal-400 shadow-xs'
					: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
			>
				<Icon name="call_received" size={15} />
				<span class="whitespace-nowrap">Terima Piutang</span>
			</button>
		</div>

		{#if !editTransaction}
			<div class="rounded-xl border border-[#C9A96A]/25 bg-[#C9A96A]/5 p-3 space-y-2">
				<div class="flex items-center justify-between">
					<span class="text-[11px] font-semibold text-[#DFC18A] flex items-center gap-1.5">
						<Icon name="bolt" size={14} />
						<span>Ketik Cepat (Lokal, Tanpa API)</span>
					</span>
				</div>
				<div class="flex gap-2">
					<Input
						id="quick-nl-input"
						type="text"
						placeholder="mis. Makan siang warteg 25rb tunai kemarin"
						bind:value={quickNlText}
						onkeydown={(event) => {
							if (event.key === 'Enter') {
								event.preventDefault();
								applyNaturalLanguageInput();
							}
						}}
						className="text-xs flex-1"
					/>
					<Button
						type="button"
						variant="secondary"
						onclick={applyNaturalLanguageInput}
						className="text-xs px-3 shrink-0"
					>
						Urai
					</Button>
				</div>
				{#if quickNlHints.length > 0}
					<div class="flex flex-wrap gap-1.5 text-[10px] text-[#8E8B96]">
						{#each quickNlHints as hint (hint)}
							<span class="rounded-md bg-white/5 px-2 py-0.5 text-[#DFC18A]">{hint}</span>
						{/each}
					</div>
				{/if}
			</div>
		{/if}

		<!-- Form with SvelteKit enhance & Double Submit Lock -->
		<form
			id="quick-transaction-form"
			method="POST"
			action={editTransaction ? '/transactions?/update' : '/transactions?/create'}
			enctype="multipart/form-data"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success(
							editTransaction ? 'Transaksi berhasil diperbarui.' : 'Transaksi berhasil dicatat.',
							'Transaksi Berhasil'
						);
						onclose();
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal menyimpan transaksi.',
							'Transaksi Gagal'
						);
					}
				};
			}}
			class="space-y-4"
		>
			<input type="hidden" name="type" value={transactionType} />
			{#if editTransaction}
				<input type="hidden" name="transactionId" value={editTransaction.id} />
				{#if transactionType === 'RECEIVABLE_DISBURSEMENT' && editTransaction.debtRecordId}
					<input type="hidden" name="debtRecordId" value={editTransaction.debtRecordId} />
				{/if}
			{/if}

			<!-- Baris 1: Nominal & Tanggal Transaksi (Sejajar 1 Baris) -->
			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Nominal Transaksi" htmlFor="quick-amount" required={true}>
					<CurrencyInput
						id="quick-amount"
						name="amount"
						placeholder="50.000"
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

			<!-- Baris 2: Dynamic Fields per Transaction Type -->
			{#if transactionType === 'TRANSFER'}
				<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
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
				<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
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
							<div
								class="flex h-10 items-center rounded-xl border border-white/10 bg-white/5 px-3.5 text-xs text-[#8E8B96]"
							>
								Tidak ada utang aktif yang belum lunas.
							</div>
						{/if}
					</FormField>
				</div>
			{:else if transactionType === 'RECEIVABLE_DISBURSEMENT'}
				<div class="space-y-3">
					<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
						<FormField
							label="Rekening Sumber Dana"
							htmlFor="quick-account-receivable-out"
							required={true}
						>
							<Select
								id="quick-account-receivable-out"
								name="accountId"
								bind:value={accountIdInput}
								options={accountOptions}
							/>
						</FormField>

						{#if !editTransaction?.debtRecordId}
							<FormField
								label="Nama Peminjam / Debitur"
								htmlFor="quick-borrower-name"
								required={true}
							>
								<Input
									id="quick-borrower-name"
									name="borrowerName"
									type="text"
									placeholder="mis. Budi Santoso, Rina"
									bind:value={borrowerNameInput}
									required={true}
									errorMessage={borrowerErrorMessage}
									oninput={validateBorrowerRealtime}
									onblur={validateBorrowerRealtime}
								/>
							</FormField>
						{:else}
							<FormField label="Tanggal Jatuh Tempo Baru (Opsional)" htmlFor="quick-due-date-edit">
								<Input
									id="quick-due-date-edit"
									name="dueDate"
									type="date"
									bind:value={dueDateInput}
								/>
							</FormField>
						{/if}
					</div>

					{#if !editTransaction?.debtRecordId}
						<FormField label="Tanggal Jatuh Tempo (Opsional)" htmlFor="quick-due-date">
							<Input id="quick-due-date" name="dueDate" type="date" bind:value={dueDateInput} />
						</FormField>
					{/if}
				</div>
			{:else if transactionType === 'RECEIVABLE_PAYMENT'}
				<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
					<FormField
						label="Rekening Penerima Dana"
						htmlFor="quick-account-receivable-in"
						required={true}
					>
						<Select
							id="quick-account-receivable-in"
							name="accountId"
							bind:value={accountIdInput}
							options={accountOptions}
						/>
					</FormField>

					<FormField label="Catatan Piutang" htmlFor="quick-receivable-record" required={true}>
						{#if receivableOptions.length > 0}
							<Select
								id="quick-receivable-record"
								name="debtRecordId"
								bind:value={debtRecordIdInput}
								options={receivableOptions}
							/>
						{:else}
							<div
								class="flex h-10 items-center rounded-xl border border-white/10 bg-white/5 px-3.5 text-xs text-[#8E8B96]"
							>
								Tidak ada piutang aktif yang belum tertagih.
							</div>
						{/if}
					</FormField>
				</div>
			{:else if transactionType === 'INCOME'}
				<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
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
				<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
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
							: transactionType === 'RECEIVABLE_DISBURSEMENT'
								? 'mis. Pinjaman modal Budi, Talangan tiket dinas'
								: transactionType === 'RECEIVABLE_PAYMENT'
									? 'mis. Pelunasan piutang Budi via transfer'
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
			<FormField
				label="Upload Bukti Struk (Opsional)"
				htmlFor="quick-receipt"
				helperText={editTransaction?.receiptPath
					? 'Unggah file baru untuk mengganti bukti foto yang tersimpan, atau biarkan kosong.'
					: 'Maks. 5MB (JPG, PNG, WebP)'}
			>
				{#if editTransaction?.receiptPath}
					<div
						class="mb-2 flex items-center justify-between rounded-xl border border-[#C9A96A]/20 bg-[#C9A96A]/10 p-2.5 text-xs text-[#DFC18A]"
					>
						<div class="flex items-center gap-2">
							<Icon name="image" size={15} />
							<span>Bukti struk saat ini tersimpan</span>
						</div>
						<a
							href={editTransaction.receiptPath}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex items-center gap-1 underline hover:text-white"
						>
							<Icon name="open_in_new" size={12} />
							<span>Lihat Foto</span>
						</a>
					</div>
				{/if}
				<div class="flex flex-col gap-2 sm:flex-row sm:items-center">
					<input
						id="quick-receipt"
						name="receipt"
						type="file"
						accept="image/jpeg,image/png,image/webp"
						onchange={(event) => {
							const files = (event.currentTarget as HTMLInputElement).files;
							selectedReceiptFile = files && files.length > 0 ? files[0] : null;
						}}
						class="w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] p-1.5 text-xs text-[#8E8B96] transition-colors file:mr-3 file:rounded-xl file:border-0 file:bg-[#C9A96A]/15 file:px-4 file:py-2.5 file:text-xs file:font-semibold file:text-[#DFC18A] hover:file:bg-[#C9A96A]/25 focus:border-[#C9A96A]/50"
					/>
					{#if selectedReceiptFile}
						<Button
							type="button"
							variant="secondary"
							onclick={handleScanReceiptOcr}
							disabled={isScanningReceipt}
							isLoading={isScanningReceipt}
							loadingText="Memindai..."
							className="shrink-0 text-xs px-3 py-2.5 gap-1.5"
						>
							<Icon name="document_scanner" size={15} />
							<span>Scan Struk Lokal</span>
						</Button>
					{/if}
				</div>
			</FormField>
		</form>
	</div>
</ModalDialog>
