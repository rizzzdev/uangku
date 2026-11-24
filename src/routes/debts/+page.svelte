<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button, Card, CurrencyInput, Icon, Input, Select } from '#lib/components/atoms';
	import { EmptyStateAlert, FormField, ModalDialog } from '#lib/components/molecules';
	import { DebtCardGrid, type DebtCardItem } from '#lib/components/organisms';
	import { toast } from '#lib/stores/toast';
	import { validateFieldValue } from '#lib/utils/validation';
	import {
		createDebtRecordSchema,
		updateDebtRecordSchema,
		recordDebtPaymentSchema
	} from '#lib/modules/financial/validator';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	let isCreateModalOpen = $state(false);
	let isEditModalOpen = $state(false);
	let isDeleteModalOpen = $state(false);
	let isPayModalOpen = $state(false);
	let isSubmitting = $state(false);

	// Selected Debt for Payment
	let targetDebt = $state<DebtCardItem | null>(null);

	// Selected Debt for Deletion
	let targetDebtToDelete = $state<DebtCardItem | null>(null);

	// Create Form State
	let creditorName = $state('');
	let principalAmount = $state('');
	let remainingAmount = $state('');
	let dueDate = $state('');
	let debtNotes = $state('');

	// Edit Form State
	let editDebtId = $state('');
	let editCreditorName = $state('');
	let editPrincipalAmount = $state('');
	let editRemainingAmount = $state('');
	let editDueDate = $state('');
	let editDebtNotes = $state('');

	// Payment Form State
	let paymentAmount = $state('');
	let paymentAccountId = $state('');
	let paymentDate = $state(new Date().toISOString().slice(0, 10));
	let paymentNotes = $state('');

	$effect(() => {
		if (!paymentAccountId && data.financialAccounts.length > 0) {
			paymentAccountId = data.financialAccounts[0].id;
		}
	});

	// Realtime instant validation errors
	let creditorError = $state('');
	let principalError = $state('');
	let editCreditorError = $state('');
	let editPrincipalError = $state('');
	let editRemainingError = $state('');
	let paymentError = $state('');

	function validateCreditorRealtime(): void {
		creditorError = validateFieldValue(createDebtRecordSchema, 'creditorName', creditorName);
	}

	function validatePrincipalRealtime(): void {
		principalError = validateFieldValue(createDebtRecordSchema, 'principalAmount', principalAmount);
	}

	function validateEditCreditorRealtime(): void {
		editCreditorError = validateFieldValue(updateDebtRecordSchema, 'creditorName', editCreditorName);
	}

	function validateEditPrincipalRealtime(): void {
		editPrincipalError = validateFieldValue(
			updateDebtRecordSchema,
			'principalAmount',
			editPrincipalAmount
		);
	}

	function validateEditRemainingRealtime(): void {
		editRemainingError = validateFieldValue(
			updateDebtRecordSchema,
			'remainingAmount',
			editRemainingAmount
		);
	}

	function validatePaymentRealtime(): void {
		const baseError = validateFieldValue(recordDebtPaymentSchema, 'paymentAmount', paymentAmount);
		if (baseError) {
			paymentError = baseError;
			return;
		}
		const numericValue = parseFloat(paymentAmount);
		if (targetDebt && numericValue > targetDebt.remainingAmount) {
			paymentError = `Nominal tidak boleh melebihi sisa utang (Rp ${targetDebt.remainingAmount.toLocaleString('id-ID')}).`;
		} else {
			paymentError = '';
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

	function openPaymentDialog(selectedDebt: DebtCardItem): void {
		targetDebt = selectedDebt;
		paymentAmount = String(selectedDebt.remainingAmount);
		paymentError = '';
		isPayModalOpen = true;
	}

	function openEditDialog(selectedDebt: DebtCardItem): void {
		editDebtId = selectedDebt.id;
		editCreditorName = selectedDebt.creditorName;
		editPrincipalAmount = String(selectedDebt.principalAmount);
		editRemainingAmount = String(selectedDebt.remainingAmount);
		editDueDate = selectedDebt.dueDate ? selectedDebt.dueDate.slice(0, 10) : '';
		editDebtNotes = selectedDebt.notes || '';
		editCreditorError = '';
		editPrincipalError = '';
		editRemainingError = '';
		isEditModalOpen = true;
	}

	function openDeleteDialog(selectedDebt: DebtCardItem): void {
		targetDebtToDelete = selectedDebt;
		isDeleteModalOpen = true;
	}

	const formattedDebts: DebtCardItem[] = $derived(
		data.debtRecords.map((debt) => ({
			id: debt.id,
			creditorName: debt.creditorName,
			principalAmount: debt.principalAmount,
			remainingAmount: debt.remainingAmount,
			dueDate: debt.dueDate ? debt.dueDate.toISOString() : null,
			status: debt.status,
			notes: debt.notes || null
		}))
	);
</script>

<div class="space-y-6">
	<!-- Header -->
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-2 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Manajemen Utang & Kewajiban
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Lacak sisa saldo pinjaman, jadwal jatuh tempo, dan riwayat pembayaran cicilan.
			</p>
		</div>
		<Button variant="primary" onclick={() => (isCreateModalOpen = true)} className="text-xs py-2.5">
			<Icon name="add" size={16} />
			<span>Catat Utang Baru</span>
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

	<!-- Debt Summary Metrics Grid -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
		<Card className="p-5">
			<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
				Total Kewajiban Berjalan
			</span>
			<div class="money mt-1 font-display text-2xl font-semibold text-red-400 sm:text-3xl">
				{formatRupiah(data.summary.totalRemaining)}
			</div>
			<div class="mt-1 text-xs text-[#5E5B66]">
				{data.summary.activeCount} Pinjaman Belum Lunas
			</div>
		</Card>

		<Card className="p-5">
			<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
				Total Pokok Awal
			</span>
			<div class="money mt-1 font-display text-2xl font-semibold text-[#F2F0EA] sm:text-3xl">
				{formatRupiah(data.summary.totalPrincipal)}
			</div>
			<div class="mt-1 text-xs text-[#5E5B66]">Akumulasi seluruh pinjaman tercatat</div>
		</Card>

		<Card className="p-5">
			<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
				Sudah Dilunasi
			</span>
			<div class="money mt-1 font-display text-2xl font-semibold text-emerald-400 sm:text-3xl">
				{formatRupiah(data.summary.totalPaid)}
			</div>
			<div class="mt-1 text-xs text-[#5E5B66]">
				{data.summary.totalPrincipal > 0
					? Math.round((data.summary.totalPaid / data.summary.totalPrincipal) * 100)
					: 0}% dari total pinjaman
			</div>
		</Card>
	</div>

	<!-- Debts Grid -->
	{#if data.debtRecords.length === 0}
		<EmptyStateAlert
			title="Tidak Ada Kewajiban Utang"
			description="Saat ini Anda tidak memiliki catatan utang berjalan. Keuangan Anda bebas dari liabilitas."
			icon="done_all"
		>
			{#snippet actionSnippet()}
				<Button variant="secondary" onclick={() => (isCreateModalOpen = true)}>
					<Icon name="add" size={16} />
					<span>Catat Utang Baru</span>
				</Button>
			{/snippet}
		</EmptyStateAlert>
	{:else}
		<DebtCardGrid
			debtRecords={formattedDebts}
			onopenpayment={openPaymentDialog}
			oneditdebt={openEditDialog}
			ondeletedebt={openDeleteDialog}
		/>
	{/if}

	<!-- Modal: Create Debt -->
	<ModalDialog
		isOpen={isCreateModalOpen}
		title="Catat Pinjaman / Utang Baru"
		onclose={() => (isCreateModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isCreateModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="create-debt-form"
				variant="primary"
				disabled={isSubmitting || !!creditorError || !!principalError}
				isLoading={isSubmitting}
				loadingText="Menyimpan..."
			>
				<Icon name="check" size={16} />
				<span>Simpan Pinjaman</span>
			</Button>
		{/snippet}

		<form
			id="create-debt-form"
			method="POST"
			action="?/createDebt"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Pinjaman berhasil dicatat.', 'Utang Tersimpan');
						isCreateModalOpen = false;
						creditorName = '';
						principalAmount = '';
						remainingAmount = '';
						dueDate = '';
						debtNotes = '';
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(failureData?.errorMessage || 'Gagal mencatat utang.', 'Operasi Gagal');
					}
				};
			}}
			class="space-y-4"
		>
			<FormField label="Nama Kreditur / Lembaga" htmlFor="debt-creditor" required={true}>
				<Input
					id="debt-creditor"
					name="creditorName"
					type="text"
					placeholder="mis. Cicilan Laptop BCA, Pinjaman Rekan"
					bind:value={creditorName}
					required={true}
					errorMessage={creditorError}
					oninput={validateCreditorRealtime}
					onblur={validateCreditorRealtime}
				/>
			</FormField>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Pokok Pinjaman" htmlFor="debt-principal" required={true}>
					<CurrencyInput
						id="debt-principal"
						name="principalAmount"
						placeholder="5.000.000"
						bind:value={principalAmount}
						required={true}
						errorMessage={principalError}
						oninput={validatePrincipalRealtime}
						onblur={validatePrincipalRealtime}
					/>
				</FormField>

				<FormField label="Sisa Utang Saat Ini" htmlFor="debt-remaining">
					<CurrencyInput
						id="debt-remaining"
						name="remainingAmount"
						placeholder="Samakan jika baru pinjam"
						bind:value={remainingAmount}
					/>
				</FormField>
			</div>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Tanggal Jatuh Tempo" htmlFor="debt-due-date">
					<Input id="debt-due-date" name="dueDate" type="date" bind:value={dueDate} />
				</FormField>

				<FormField label="Catatan Tambahan (Opsional)" htmlFor="debt-notes">
					<Input
						id="debt-notes"
						name="notes"
						type="text"
						placeholder="mis. Cicilan 6 bulan"
						bind:value={debtNotes}
					/>
				</FormField>
			</div>
		</form>
	</ModalDialog>

	<!-- Modal: Pay Debt Installment -->
	<ModalDialog
		isOpen={isPayModalOpen}
		title="Bayar Cicilan: {targetDebt?.creditorName || ''}"
		onclose={() => (isPayModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isPayModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="pay-debt-form"
				variant="primary"
				disabled={isSubmitting || !!paymentError}
				isLoading={isSubmitting}
				loadingText="Memproses..."
			>
				<Icon name="payments" size={16} />
				<span>Konfirmasi Pembayaran</span>
			</Button>
		{/snippet}

		<form
			id="pay-debt-form"
			method="POST"
			action="?/payDebt"
			enctype="multipart/form-data"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Pembayaran cicilan berhasil dicatat.', 'Cicilan Berhasil');
						isPayModalOpen = false;
						paymentAmount = '';
						paymentNotes = '';
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(failureData?.errorMessage || 'Gagal memproses pembayaran cicilan.', 'Pembayaran Gagal');
					}
				};
			}}
			class="space-y-4"
		>
			<input type="hidden" name="debtRecordId" value={targetDebt?.id || ''} />

			<div
				class="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] p-3.5 text-xs"
			>
				<span class="text-[#8E8B96]">Sisa Saldo Pinjaman:</span>
				<span class="money font-display text-sm font-semibold text-red-400">
					{formatRupiah(targetDebt?.remainingAmount || 0)}
				</span>
			</div>

			<!-- Baris 1: Nominal & Tanggal Pembayaran Sejajar (Sama seperti di /transactions) -->
			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Nominal Pembayaran" htmlFor="pay-amount" required={true}>
					<CurrencyInput
						id="pay-amount"
						name="paymentAmount"
						placeholder="0"
						bind:value={paymentAmount}
						required={true}
						errorMessage={paymentError}
						oninput={validatePaymentRealtime}
						onblur={validatePaymentRealtime}
					/>
				</FormField>

				<FormField label="Tanggal Pembayaran" htmlFor="pay-date" required={true}>
					<Input
						id="pay-date"
						name="paymentDate"
						type="date"
						bind:value={paymentDate}
						required={true}
					/>
				</FormField>
			</div>

			<!-- Baris 2: Sumber Rekening Pembayaran -->
			<FormField label="Sumber Rekening Pembayaran" htmlFor="pay-account" required={true}>
				<Select
					id="pay-account"
					name="accountId"
					bind:value={paymentAccountId}
					options={data.financialAccounts.map((accountItem) => ({
						value: accountItem.id,
						label: `${accountItem.name} (Saldo: Rp ${accountItem.balance.toLocaleString('id-ID')})`
					}))}
				/>
			</FormField>

			<!-- Baris 3: Keterangan Cicilan -->
			<FormField label="Keterangan Cicilan (Opsional)" htmlFor="pay-notes">
				<Input
					id="pay-notes"
					name="notes"
					type="text"
					placeholder="mis. Cicilan bulan ke-3"
					bind:value={paymentNotes}
				/>
			</FormField>

			<!-- Baris 4: Upload Bukti Struk (Baris Tersendiri) -->
			<FormField
				label="Upload Bukti Struk (Opsional)"
				htmlFor="pay-receipt"
				helperText="Maks. 5MB (JPG, PNG, WebP)"
			>
				<div class="relative w-full">
					<input
						id="pay-receipt"
						name="receipt"
						type="file"
						accept="image/jpeg,image/png,image/webp"
						class="w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] p-1.5 text-xs text-[#8E8B96] transition-colors file:mr-3 file:rounded-xl file:border-0 file:bg-[#C9A96A]/15 file:px-4 file:py-2.5 file:text-xs file:font-semibold file:text-[#DFC18A] hover:file:bg-[#C9A96A]/25 focus:border-[#C9A96A]/50"
					/>
				</div>
			</FormField>
		</form>
	</ModalDialog>

	<!-- Modal: Edit Debt -->
	<ModalDialog
		isOpen={isEditModalOpen}
		title="Ubah Data Pinjaman / Utang"
		onclose={() => (isEditModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isEditModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="edit-debt-form"
				variant="primary"
				disabled={isSubmitting || !!editCreditorError || !!editPrincipalError || !!editRemainingError}
				isLoading={isSubmitting}
				loadingText="Menyimpan..."
			>
				<Icon name="check" size={16} />
				<span>Perbarui Pinjaman</span>
			</Button>
		{/snippet}

		<form
			id="edit-debt-form"
			method="POST"
			action="?/updateDebt"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Data pinjaman berhasil diperbarui.', 'Pembaruan Berhasil');
						isEditModalOpen = false;
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(failureData?.errorMessage || 'Gagal memperbarui catatan utang.', 'Pembaruan Gagal');
					}
				};
			}}
			class="space-y-4"
		>
			<input type="hidden" name="debtRecordId" value={editDebtId} />

			<FormField label="Nama Kreditur / Lembaga" htmlFor="edit-debt-creditor" required={true}>
				<Input
					id="edit-debt-creditor"
					name="creditorName"
					type="text"
					placeholder="mis. Cicilan Laptop BCA, Pinjaman Rekan"
					bind:value={editCreditorName}
					required={true}
					errorMessage={editCreditorError}
					oninput={validateEditCreditorRealtime}
					onblur={validateEditCreditorRealtime}
				/>
			</FormField>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Pokok Pinjaman" htmlFor="edit-debt-principal" required={true}>
					<CurrencyInput
						id="edit-debt-principal"
						name="principalAmount"
						placeholder="5.000.000"
						bind:value={editPrincipalAmount}
						required={true}
						errorMessage={editPrincipalError}
						oninput={validateEditPrincipalRealtime}
						onblur={validateEditPrincipalRealtime}
					/>
				</FormField>

				<FormField label="Sisa Utang Saat Ini" htmlFor="edit-debt-remaining" required={true}>
					<CurrencyInput
						id="edit-debt-remaining"
						name="remainingAmount"
						placeholder="0"
						bind:value={editRemainingAmount}
						required={true}
						errorMessage={editRemainingError}
						oninput={validateEditRemainingRealtime}
						onblur={validateEditRemainingRealtime}
					/>
				</FormField>
			</div>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Tanggal Jatuh Tempo" htmlFor="edit-debt-due-date">
					<Input id="edit-debt-due-date" name="dueDate" type="date" bind:value={editDueDate} />
				</FormField>

				<FormField label="Catatan Tambahan (Opsional)" htmlFor="edit-debt-notes">
					<Input
						id="edit-debt-notes"
						name="notes"
						type="text"
						placeholder="mis. Cicilan 6 bulan"
						bind:value={editDebtNotes}
					/>
				</FormField>
			</div>
		</form>
	</ModalDialog>

	<!-- Modal: Delete Debt Confirmation -->
	<ModalDialog
		isOpen={isDeleteModalOpen}
		title="Hapus Catatan Utang?"
		onclose={() => (isDeleteModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isDeleteModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="delete-debt-form"
				variant="danger"
				isLoading={isSubmitting}
				loadingText="Menghapus..."
			>
				<Icon name="delete" size={16} />
				<span>Ya, Hapus Utang</span>
			</Button>
		{/snippet}

		<form
			id="delete-debt-form"
			method="POST"
			action="?/deleteDebt"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Catatan utang berhasil dihapus.', 'Utang Dihapus');
						isDeleteModalOpen = false;
						targetDebtToDelete = null;
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(failureData?.errorMessage || 'Gagal menghapus catatan utang.', 'Penghapusan Gagal');
					}
				};
			}}
			class="space-y-3"
		>
			<input type="hidden" name="debtId" value={targetDebtToDelete?.id || ''} />

			<div class="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
				<Icon name="warning" size={20} className="text-red-400 shrink-0 mt-0.5" />
				<div class="text-xs text-[#EAE6DF] space-y-1">
					<p class="font-medium text-red-200">
						Anda akan menghapus pinjaman <strong class="text-white">{targetDebtToDelete?.creditorName}</strong>.
					</p>
					<p class="text-[#8E8B96]">
						Sisa kewajiban: <strong class="text-red-300">{formatRupiah(targetDebtToDelete?.remainingAmount ?? 0)}</strong>.
						Catatan pinjaman tidak dapat dihapus jika sudah ada riwayat transaksi pembayaran cicilan yang tercatat demi integritas saldo kas.
					</p>
				</div>
			</div>
		</form>
	</ModalDialog>
</div>
