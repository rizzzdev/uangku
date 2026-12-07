<script lang="ts">
	import { enhance } from '$app/forms';
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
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
	import { simulateDebtPayoff } from '#lib/modules/financial/wealth-helper';
	import type { DebtTypeEnum } from '#lib/modules/financial';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	let activeTab = $state<DebtTypeEnum>('PAYABLE');
	let statusFilter = $state<'ALL' | 'ACTIVE' | 'PAID'>('ALL');
	let extraMonthlyPayoffBudget = $state('500000');
	let hasInitializedTab = false;

	const snowballSimulation = $derived(
		simulateDebtPayoff(data.debtRecords, Number(extraMonthlyPayoffBudget) || 0, 'SNOWBALL')
	);
	const avalancheSimulation = $derived(
		simulateDebtPayoff(data.debtRecords, Number(extraMonthlyPayoffBudget) || 0, 'AVALANCHE')
	);

	$effect.pre(() => {
		if (!hasInitializedTab) {
			activeTab = data.initialTab;
			hasInitializedTab = true;
		}
	});

	function switchTab(nextTab: DebtTypeEnum): void {
		activeTab = nextTab;
		if (typeof window !== 'undefined') {
			const nextTabParam = nextTab === 'RECEIVABLE' ? 'piutang' : 'utang';
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			void replaceState(`${resolve('/debts')}?tab=${nextTabParam}`, {});
		}
	}

	let isCreateModalOpen = $state(false);
	let isEditModalOpen = $state(false);
	let isDeleteModalOpen = $state(false);
	let isPayModalOpen = $state(false);
	let isSubmitting = $state(false);

	// Selected Record for Payment / Edit / Deletion
	let targetDebt = $state<DebtCardItem | null>(null);
	let targetDebtToDelete = $state<DebtCardItem | null>(null);

	// Create Form State
	let createRecordType = $state<DebtTypeEnum>('PAYABLE');
	let creditorName = $state('');
	let principalAmount = $state('');
	let remainingAmount = $state('');
	let dueDate = $state('');
	let debtNotes = $state('');
	let recordAsTransaction = $state(true);
	let disbursementAccountId = $state('');
	let disbursementDate = $state(new Date().toISOString().slice(0, 10));

	// Edit Form State
	let editDebtId = $state('');
	let editRecordType = $state<DebtTypeEnum>('PAYABLE');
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
		if (!disbursementAccountId && data.financialAccounts.length > 0) {
			disbursementAccountId = data.financialAccounts[0].id;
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
		editCreditorError = validateFieldValue(
			updateDebtRecordSchema,
			'creditorName',
			editCreditorName
		);
	}

	function validateEditPrincipalRealtime(): void {
		editPrincipalError = validateFieldValue(
			updateDebtRecordSchema,
			'principalAmount',
			editPrincipalAmount
		);
	}

	function validateEditRemainingRealtime(): void {
		const baseError = validateFieldValue(
			updateDebtRecordSchema,
			'remainingAmount',
			editRemainingAmount
		);
		if (baseError) {
			editRemainingError = baseError;
			return;
		}
		const principalVal = parseFloat(editPrincipalAmount);
		const remainingVal = parseFloat(editRemainingAmount);
		if (!Number.isNaN(principalVal) && !Number.isNaN(remainingVal) && remainingVal > principalVal) {
			editRemainingError = 'Sisa nominal tidak boleh melebihi pokok pinjaman.';
		} else {
			editRemainingError = '';
		}
	}

	function validatePaymentRealtime(): void {
		const baseError = validateFieldValue(recordDebtPaymentSchema, 'paymentAmount', paymentAmount);
		if (baseError) {
			paymentError = baseError;
			return;
		}
		const numericValue = parseFloat(paymentAmount);
		if (targetDebt && numericValue > targetDebt.remainingAmount) {
			const entityLabel = targetDebt.type === 'RECEIVABLE' ? 'sisa piutang' : 'sisa utang';
			paymentError = `Nominal tidak boleh melebihi ${entityLabel} (Rp ${targetDebt.remainingAmount.toLocaleString('id-ID')}).`;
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

	function openCreateDialog(recordType: DebtTypeEnum = activeTab): void {
		createRecordType = recordType;
		creditorName = '';
		principalAmount = '';
		remainingAmount = '';
		dueDate = '';
		debtNotes = '';
		recordAsTransaction = recordType === 'RECEIVABLE';
		disbursementDate = new Date().toISOString().slice(0, 10);
		creditorError = '';
		principalError = '';
		isCreateModalOpen = true;
	}

	function openPaymentDialog(selectedDebt: DebtCardItem): void {
		targetDebt = selectedDebt;
		paymentAmount = String(selectedDebt.remainingAmount);
		paymentNotes = '';
		paymentError = '';
		isPayModalOpen = true;
	}

	function openEditDialog(selectedDebt: DebtCardItem): void {
		editDebtId = selectedDebt.id;
		editRecordType = selectedDebt.type;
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

	const formattedPayables: DebtCardItem[] = $derived(
		data.debtRecords.map((debt) => ({
			id: debt.id,
			type: debt.type || 'PAYABLE',
			creditorName: debt.creditorName,
			principalAmount: debt.principalAmount,
			remainingAmount: debt.remainingAmount,
			dueDate: debt.dueDate ? debt.dueDate.toISOString() : null,
			status: debt.status,
			notes: debt.notes || null
		}))
	);

	const formattedReceivables: DebtCardItem[] = $derived(
		data.receivableRecords.map((receivable) => ({
			id: receivable.id,
			type: receivable.type || 'RECEIVABLE',
			creditorName: receivable.creditorName,
			principalAmount: receivable.principalAmount,
			remainingAmount: receivable.remainingAmount,
			dueDate: receivable.dueDate ? receivable.dueDate.toISOString() : null,
			status: receivable.status,
			notes: receivable.notes || null
		}))
	);

	const activeTabRecords = $derived(
		activeTab === 'RECEIVABLE' ? formattedReceivables : formattedPayables
	);

	const filteredRecords = $derived(
		activeTabRecords.filter((item) => {
			if (statusFilter === 'ACTIVE') return item.status !== 'PAID';
			if (statusFilter === 'PAID') return item.status === 'PAID';
			return true;
		})
	);

	const activeSummary = $derived(
		activeTab === 'RECEIVABLE' ? data.receivableSummary : data.summary
	);

	const isReceivableTab = $derived(activeTab === 'RECEIVABLE');
	const isCreateReceivable = $derived(createRecordType === 'RECEIVABLE');
</script>

<div class="space-y-6">
	<!-- Header -->
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-2 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Manajemen Utang & Piutang
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Pantau kewajiban utang, tagihan piutang kepada pihak lain, jatuh tempo, dan riwayat
				mutasinya.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<Button
				variant="primary"
				onclick={() => openCreateDialog(activeTab)}
				className="text-xs py-2.5"
			>
				<Icon name="add" size={16} />
				<span>{isReceivableTab ? 'Catat Piutang Baru' : 'Catat Utang Baru'}</span>
			</Button>
		</div>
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

	<!-- Net Position Overview Strip -->
	<Card className="p-4 sm:p-5">
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:divide-x sm:divide-white/[0.07]">
			<div class="flex items-center justify-between sm:justify-start sm:gap-3 sm:pr-4">
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400"
				>
					<Icon name="arrow_upward" size={20} />
				</div>
				<div class="text-right sm:text-left">
					<div class="text-[11px] font-semibold tracking-wider text-[#8E8B96] uppercase">
						Total Sisa Utang
					</div>
					<div class="money font-display text-lg font-semibold text-red-400">
						{formatRupiah(data.summary.totalRemaining)}
					</div>
				</div>
			</div>

			<div class="flex items-center justify-between sm:justify-start sm:gap-3 sm:px-4">
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400"
				>
					<Icon name="arrow_downward" size={20} />
				</div>
				<div class="text-right sm:text-left">
					<div class="text-[11px] font-semibold tracking-wider text-[#8E8B96] uppercase">
						Total Sisa Piutang
					</div>
					<div class="money font-display text-lg font-semibold text-sky-400">
						{formatRupiah(data.receivableSummary.totalRemaining)}
					</div>
				</div>
			</div>

			<div class="flex items-center justify-between sm:justify-start sm:gap-3 sm:pl-4">
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl {data.netPosition >=
					0
						? 'bg-emerald-500/10 text-emerald-400'
						: 'bg-amber-500/10 text-amber-400'}"
				>
					<Icon name="balance" size={20} />
				</div>
				<div class="text-right sm:text-left">
					<div class="text-[11px] font-semibold tracking-wider text-[#8E8B96] uppercase">
						Posisi Bersih (Piutang − Utang)
					</div>
					<div
						class="money font-display text-lg font-semibold {data.netPosition >= 0
							? 'text-emerald-400'
							: 'text-amber-400'}"
					>
						{data.netPosition > 0 ? '+' : ''}{formatRupiah(data.netPosition)}
					</div>
				</div>
			</div>
		</div>
	</Card>

	{#if data.debtRecords.some((item) => item.status !== 'PAID')}
		<Card className="p-4 sm:p-5 space-y-3 border-[#C9A96A]/20">
			<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h3 class="font-display text-sm font-semibold text-[#DFC18A] flex items-center gap-1.5">
						<Icon name="calculate" size={18} />
						<span>Simulasi Pelunasan Utang: Snowball vs. Avalanche</span>
					</h3>
					<p class="text-[11px] text-[#8E8B96]">
						Bandingkan strategi melunasi utang terkecil dulu (Snowball) vs. bunga tertinggi dulu (Avalanche).
					</p>
				</div>
				<div class="flex items-center gap-2 text-xs">
					<span class="text-[#8E8B96]">Dana Ekstra / Bln (Rp):</span>
					<Input
						id="extra-payoff-budget"
						type="number"
						bind:value={extraMonthlyPayoffBudget}
						className="w-32 text-xs"
					/>
				</div>
			</div>

			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<div class="rounded-xl border border-white/10 bg-[#1B1B21] p-3 text-xs">
					<div class="font-semibold text-[#F2F0EA]">Snowball (Saldo Terkecil Dulu)</div>
					<div class="mt-1 text-[#8E8B96]">
						Lunas dalam <span class="font-bold text-[#DFC18A]">{snowballSimulation.monthsToDebtFree} bulan</span>
						&bull; Total Bunga: <span class="money text-[#F2F0EA]">{formatRupiah(snowballSimulation.totalInterestPaid)}</span>
					</div>
				</div>
				<div class="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs">
					<div class="font-semibold text-emerald-300">Avalanche (Bunga Tertinggi Dulu)</div>
					<div class="mt-1 text-[#8E8B96]">
						Lunas dalam <span class="font-bold text-emerald-400">{avalancheSimulation.monthsToDebtFree} bulan</span>
						&bull; Total Bunga: <span class="money text-[#F2F0EA]">{formatRupiah(avalancheSimulation.totalInterestPaid)}</span>
					</div>
				</div>
			</div>
		</Card>
	{/if}

	<!-- Tab Switcher & Status Filter -->
	<div
		class="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-3 sm:flex-row sm:items-center"
	>
		<div class="flex items-center gap-2 overflow-x-auto">
			<button
				type="button"
				onclick={() => switchTab('PAYABLE')}
				class="flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors {activeTab ===
				'PAYABLE'
					? 'border border-rose-500/30 bg-rose-500/20 text-rose-400'
					: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
			>
				<Icon name="account_balance" size={16} />
				<span class="whitespace-nowrap">Utang ({data.debtRecords.length})</span>
			</button>

			<button
				type="button"
				onclick={() => switchTab('RECEIVABLE')}
				class="flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors {activeTab ===
				'RECEIVABLE'
					? 'border border-sky-500/30 bg-sky-500/20 text-sky-400'
					: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
			>
				<Icon name="request_quote" size={16} />
				<span class="whitespace-nowrap">Piutang ({data.receivableRecords.length})</span>
			</button>
		</div>

		<div class="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#141419] p-1">
			<button
				type="button"
				onclick={() => (statusFilter = 'ALL')}
				class="cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors {statusFilter ===
				'ALL'
					? 'bg-[#C9A96A]/20 text-[#DFC18A]'
					: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
			>
				Semua ({activeTabRecords.length})
			</button>
			<button
				type="button"
				onclick={() => (statusFilter = 'ACTIVE')}
				class="cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors {statusFilter ===
				'ACTIVE'
					? 'bg-[#C9A96A]/20 text-[#DFC18A]'
					: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
			>
				Aktif ({activeTabRecords.filter((r) => r.status !== 'PAID').length})
			</button>
			<button
				type="button"
				onclick={() => (statusFilter = 'PAID')}
				class="cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors {statusFilter ===
				'PAID'
					? 'bg-[#C9A96A]/20 text-[#DFC18A]'
					: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
			>
				Lunas ({activeTabRecords.filter((r) => r.status === 'PAID').length})
			</button>
		</div>
	</div>

	<!-- Tab-Specific Summary Metrics Grid -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
		<Card className="p-5">
			<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
				{isReceivableTab ? 'Total Piutang Berjalan' : 'Total Kewajiban Berjalan'}
			</span>
			<div
				class="money mt-1 font-display text-2xl font-semibold sm:text-3xl {isReceivableTab
					? 'text-sky-400'
					: 'text-red-400'}"
			>
				{formatRupiah(activeSummary.totalRemaining)}
			</div>
			<div class="mt-1 text-xs text-[#5E5B66]">
				{activeSummary.activeCount}
				{isReceivableTab ? 'Piutang Belum Tertagih' : 'Pinjaman Belum Lunas'}
			</div>
		</Card>

		<Card className="p-5">
			<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
				{isReceivableTab ? 'Total Pokok Dipinjamkan' : 'Total Pokok Awal'}
			</span>
			<div class="money mt-1 font-display text-2xl font-semibold text-[#F2F0EA] sm:text-3xl">
				{formatRupiah(activeSummary.totalPrincipal)}
			</div>
			<div class="mt-1 text-xs text-[#5E5B66]">
				{isReceivableTab
					? 'Akumulasi seluruh piutang tercatat'
					: 'Akumulasi seluruh pinjaman tercatat'}
			</div>
		</Card>

		<Card className="p-5">
			<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
				{isReceivableTab ? 'Sudah Tertagih / Kembali' : 'Sudah Dilunasi'}
			</span>
			<div class="money mt-1 font-display text-2xl font-semibold text-emerald-400 sm:text-3xl">
				{formatRupiah(activeSummary.totalPaid)}
			</div>
			<div class="mt-1 text-xs text-[#5E5B66]">
				{activeSummary.totalPrincipal > 0
					? Math.round((activeSummary.totalPaid / activeSummary.totalPrincipal) * 100)
					: 0}% dari {isReceivableTab ? 'total piutang' : 'total pinjaman'}
			</div>
		</Card>
	</div>

	<!-- Records Grid -->
	{#if filteredRecords.length === 0}
		<EmptyStateAlert
			title={statusFilter !== 'ALL'
				? 'Tidak Ada Catatan Sesuai Filter'
				: isReceivableTab
					? 'Belum Ada Catatan Piutang'
					: 'Tidak Ada Kewajiban Utang'}
			description={statusFilter !== 'ALL'
				? 'Ubah filter status untuk melihat catatan lainnya.'
				: isReceivableTab
					? 'Belum ada dana yang dipinjamkan atau tagihan kepada pihak lain yang tercatat.'
					: 'Saat ini Anda tidak memiliki catatan utang berjalan. Keuangan Anda bebas dari liabilitas.'}
			icon={isReceivableTab ? 'request_quote' : 'done_all'}
		>
			{#snippet actionSnippet()}
				{#if statusFilter !== 'ALL'}
					<Button variant="secondary" onclick={() => (statusFilter = 'ALL')}>
						<span>Tampilkan Semua</span>
					</Button>
				{:else}
					<Button variant="secondary" onclick={() => openCreateDialog(activeTab)}>
						<Icon name="add" size={16} />
						<span>{isReceivableTab ? 'Catat Piutang Baru' : 'Catat Utang Baru'}</span>
					</Button>
				{/if}
			{/snippet}
		</EmptyStateAlert>
	{:else}
		<DebtCardGrid
			debtRecords={filteredRecords}
			onopenpayment={openPaymentDialog}
			oneditdebt={openEditDialog}
			ondeletedebt={openDeleteDialog}
		/>
	{/if}

	<!-- Modal: Create Debt or Receivable -->
	<ModalDialog
		isOpen={isCreateModalOpen}
		title={isCreateReceivable ? 'Catat Piutang Baru' : 'Catat Pinjaman / Utang Baru'}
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
				<span>{isCreateReceivable ? 'Simpan Piutang' : 'Simpan Pinjaman'}</span>
			</Button>
		{/snippet}

		<form
			id="create-debt-form"
			method="POST"
			action="?/createDebt"
			enctype="multipart/form-data"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success(
							isCreateReceivable
								? 'Catatan piutang berhasil disimpan.'
								: 'Pinjaman berhasil dicatat.',
							isCreateReceivable ? 'Piutang Tersimpan' : 'Utang Tersimpan'
						);
						isCreateModalOpen = false;
						creditorName = '';
						principalAmount = '';
						remainingAmount = '';
						dueDate = '';
						debtNotes = '';
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal mencatat data utang/piutang.',
							'Operasi Gagal'
						);
					}
				};
			}}
			class="space-y-4"
		>
			<input type="hidden" name="type" value={createRecordType} />

			<!-- Type Switcher inside Modal -->
			<div class="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#17171C] p-1">
				<button
					type="button"
					onclick={() => {
						createRecordType = 'PAYABLE';
						recordAsTransaction = false;
					}}
					class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all {createRecordType ===
					'PAYABLE'
						? 'border border-rose-500/30 bg-rose-500/20 text-rose-400'
						: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
				>
					<Icon name="account_balance" size={15} />
					<span>Utang (Saya Meminjam)</span>
				</button>
				<button
					type="button"
					onclick={() => {
						createRecordType = 'RECEIVABLE';
						recordAsTransaction = true;
					}}
					class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all {createRecordType ===
					'RECEIVABLE'
						? 'border border-sky-500/30 bg-sky-500/20 text-sky-400'
						: 'text-[#8E8B96] hover:text-[#F2F0EA]'}"
				>
					<Icon name="request_quote" size={15} />
					<span>Piutang (Saya Meminjamkan)</span>
				</button>
			</div>

			<FormField
				label={isCreateReceivable ? 'Nama Peminjam / Debitur' : 'Nama Kreditur / Lembaga'}
				htmlFor="debt-creditor"
				required={true}
			>
				<Input
					id="debt-creditor"
					name="creditorName"
					type="text"
					placeholder={isCreateReceivable
						? 'mis. Budi Santoso, Rina (Talangan Makan)'
						: 'mis. Cicilan Laptop BCA, Pinjaman Rekan'}
					bind:value={creditorName}
					required={true}
					errorMessage={creditorError}
					oninput={validateCreditorRealtime}
					onblur={validateCreditorRealtime}
				/>
			</FormField>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField
					label={isCreateReceivable ? 'Nominal Pinjaman' : 'Pokok Pinjaman'}
					htmlFor="debt-principal"
					required={true}
				>
					<CurrencyInput
						id="debt-principal"
						name="principalAmount"
						placeholder="500.000"
						bind:value={principalAmount}
						required={true}
						errorMessage={principalError}
						oninput={validatePrincipalRealtime}
						onblur={validatePrincipalRealtime}
					/>
				</FormField>

				{#if !isCreateReceivable || !recordAsTransaction}
					<FormField
						label={isCreateReceivable ? 'Sisa Piutang Saat Ini' : 'Sisa Utang Saat Ini'}
						htmlFor="debt-remaining"
					>
						<CurrencyInput
							id="debt-remaining"
							name="remainingAmount"
							placeholder="Samakan jika baru"
							bind:value={remainingAmount}
						/>
					</FormField>
				{:else}
					<FormField label="Tanggal Pemberian" htmlFor="debt-tx-date" required={true}>
						<Input
							id="debt-tx-date"
							name="transactionDate"
							type="date"
							bind:value={disbursementDate}
							required={true}
						/>
					</FormField>
				{/if}
			</div>

			{#if isCreateReceivable}
				<div class="space-y-3 rounded-xl border border-sky-500/20 bg-sky-500/[0.06] p-3.5">
					<label class="flex cursor-pointer items-start gap-2.5 text-xs">
						<input
							type="checkbox"
							name="recordAsTransaction"
							bind:checked={recordAsTransaction}
							class="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#17171C] accent-sky-400"
						/>
						<div>
							<div class="font-semibold text-[#F2F0EA]">
								Catat sebagai transaksi keluar dari rekening
							</div>
							<div class="mt-0.5 text-[11px] text-[#8E8B96]">
								Aktifkan jika uang baru saja diberikan hari ini agar saldo rekening terpotong dan
								tercatat di Riwayat Transaksi. Matikan jika mencatat piutang lama.
							</div>
						</div>
					</label>

					{#if recordAsTransaction}
						<div class="space-y-3 border-t border-sky-500/15 pt-3">
							<FormField label="Rekening Sumber Dana" htmlFor="debt-source-account" required={true}>
								<Select
									id="debt-source-account"
									name="accountId"
									bind:value={disbursementAccountId}
									options={data.financialAccounts.map((accountItem) => ({
										value: accountItem.id,
										label: `${accountItem.name} (Saldo: Rp ${accountItem.balance.toLocaleString('id-ID')})`
									}))}
								/>
							</FormField>

							<FormField
								label="Upload Bukti Transfer (Opsional)"
								htmlFor="debt-disbursement-receipt"
								helperText="Maks. 5MB (JPG, PNG, WebP)"
							>
								<input
									id="debt-disbursement-receipt"
									name="receipt"
									type="file"
									accept="image/jpeg,image/png,image/webp"
									class="w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] p-1.5 text-xs text-[#8E8B96] transition-colors file:mr-3 file:rounded-xl file:border-0 file:bg-[#C9A96A]/15 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#DFC18A] hover:file:bg-[#C9A96A]/25"
								/>
							</FormField>
						</div>
					{/if}
				</div>
			{/if}

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Tanggal Jatuh Tempo" htmlFor="debt-due-date">
					<Input id="debt-due-date" name="dueDate" type="date" bind:value={dueDate} />
				</FormField>

				<FormField label="Catatan Tambahan (Opsional)" htmlFor="debt-notes">
					<Input
						id="debt-notes"
						name="notes"
						type="text"
						placeholder={isCreateReceivable
							? 'mis. Janji diganti awal bulan'
							: 'mis. Cicilan 6 bulan'}
						bind:value={debtNotes}
					/>
				</FormField>
			</div>
		</form>
	</ModalDialog>

	<!-- Modal: Pay Debt / Collect Receivable -->
	<ModalDialog
		isOpen={isPayModalOpen}
		title={targetDebt?.type === 'RECEIVABLE'
			? `Terima Pembayaran Piutang: ${targetDebt?.creditorName || ''}`
			: `Bayar Cicilan: ${targetDebt?.creditorName || ''}`}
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
				<Icon name={targetDebt?.type === 'RECEIVABLE' ? 'call_received' : 'payments'} size={16} />
				<span>
					{targetDebt?.type === 'RECEIVABLE' ? 'Konfirmasi Penerimaan' : 'Konfirmasi Pembayaran'}
				</span>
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
						toast.success(
							targetDebt?.type === 'RECEIVABLE'
								? 'Penerimaan piutang berhasil dicatat.'
								: 'Pembayaran cicilan berhasil dicatat.',
							targetDebt?.type === 'RECEIVABLE' ? 'Piutang Diterima' : 'Cicilan Berhasil'
						);
						isPayModalOpen = false;
						paymentAmount = '';
						paymentNotes = '';
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal memproses transaksi pembayaran.',
							'Operasi Gagal'
						);
					}
				};
			}}
			class="space-y-4"
		>
			<input type="hidden" name="debtRecordId" value={targetDebt?.id || ''} />

			<div
				class="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] p-3.5 text-xs"
			>
				<span class="text-[#8E8B96]">
					{targetDebt?.type === 'RECEIVABLE' ? 'Sisa Piutang:' : 'Sisa Saldo Pinjaman:'}
				</span>
				<span
					class="money font-display text-sm font-semibold {targetDebt?.type === 'RECEIVABLE'
						? 'text-sky-400'
						: 'text-red-400'}"
				>
					{formatRupiah(targetDebt?.remainingAmount || 0)}
				</span>
			</div>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField
					label={targetDebt?.type === 'RECEIVABLE' ? 'Nominal Diterima' : 'Nominal Pembayaran'}
					htmlFor="pay-amount"
					required={true}
				>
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

				<FormField label="Tanggal Transaksi" htmlFor="pay-date" required={true}>
					<Input
						id="pay-date"
						name="paymentDate"
						type="date"
						bind:value={paymentDate}
						required={true}
					/>
				</FormField>
			</div>

			<FormField
				label={targetDebt?.type === 'RECEIVABLE'
					? 'Rekening Penerima Dana'
					: 'Sumber Rekening Pembayaran'}
				htmlFor="pay-account"
				required={true}
			>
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

			<FormField label="Keterangan (Opsional)" htmlFor="pay-notes">
				<Input
					id="pay-notes"
					name="notes"
					type="text"
					placeholder={targetDebt?.type === 'RECEIVABLE'
						? 'mis. Transfer balik via BCA'
						: 'mis. Cicilan bulan ke-3'}
					bind:value={paymentNotes}
				/>
			</FormField>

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

	<!-- Modal: Edit Debt / Receivable -->
	<ModalDialog
		isOpen={isEditModalOpen}
		title={editRecordType === 'RECEIVABLE'
			? 'Ubah Data Catatan Piutang'
			: 'Ubah Data Pinjaman / Utang'}
		onclose={() => (isEditModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isEditModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="edit-debt-form"
				variant="primary"
				disabled={isSubmitting ||
					!!editCreditorError ||
					!!editPrincipalError ||
					!!editRemainingError}
				isLoading={isSubmitting}
				loadingText="Menyimpan..."
			>
				<Icon name="check" size={16} />
				<span>{editRecordType === 'RECEIVABLE' ? 'Perbarui Piutang' : 'Perbarui Pinjaman'}</span>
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
						toast.success(
							editRecordType === 'RECEIVABLE'
								? 'Data piutang berhasil diperbarui.'
								: 'Data pinjaman berhasil diperbarui.',
							'Pembaruan Berhasil'
						);
						isEditModalOpen = false;
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal memperbarui catatan.',
							'Pembaruan Gagal'
						);
					}
				};
			}}
			class="space-y-4"
		>
			<input type="hidden" name="debtRecordId" value={editDebtId} />
			<input type="hidden" name="type" value={editRecordType} />

			<FormField
				label={editRecordType === 'RECEIVABLE'
					? 'Nama Peminjam / Debitur'
					: 'Nama Kreditur / Lembaga'}
				htmlFor="edit-debt-creditor"
				required={true}
			>
				<Input
					id="edit-debt-creditor"
					name="creditorName"
					type="text"
					bind:value={editCreditorName}
					required={true}
					errorMessage={editCreditorError}
					oninput={validateEditCreditorRealtime}
					onblur={validateEditCreditorRealtime}
				/>
			</FormField>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField
					label={editRecordType === 'RECEIVABLE' ? 'Nominal Pinjaman' : 'Pokok Pinjaman'}
					htmlFor="edit-debt-principal"
					required={true}
				>
					<CurrencyInput
						id="edit-debt-principal"
						name="principalAmount"
						placeholder="500.000"
						bind:value={editPrincipalAmount}
						required={true}
						errorMessage={editPrincipalError}
						oninput={() => {
							validateEditPrincipalRealtime();
							validateEditRemainingRealtime();
						}}
						onblur={validateEditPrincipalRealtime}
					/>
				</FormField>

				<FormField
					label={editRecordType === 'RECEIVABLE' ? 'Sisa Piutang Saat Ini' : 'Sisa Utang Saat Ini'}
					htmlFor="edit-debt-remaining"
					required={true}
				>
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
					<Input id="edit-debt-notes" name="notes" type="text" bind:value={editDebtNotes} />
				</FormField>
			</div>
		</form>
	</ModalDialog>

	<!-- Modal: Delete Confirmation -->
	<ModalDialog
		isOpen={isDeleteModalOpen}
		title={targetDebtToDelete?.type === 'RECEIVABLE'
			? 'Hapus Catatan Piutang?'
			: 'Hapus Catatan Utang?'}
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
				<span>
					{targetDebtToDelete?.type === 'RECEIVABLE' ? 'Ya, Hapus Piutang' : 'Ya, Hapus Utang'}
				</span>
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
						toast.success(
							targetDebtToDelete?.type === 'RECEIVABLE'
								? 'Catatan piutang berhasil dihapus.'
								: 'Catatan utang berhasil dihapus.',
							'Catatan Dihapus'
						);
						isDeleteModalOpen = false;
						targetDebtToDelete = null;
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal menghapus catatan.',
							'Penghapusan Gagal'
						);
					}
				};
			}}
			class="space-y-3"
		>
			<input type="hidden" name="debtId" value={targetDebtToDelete?.id || ''} />

			<div class="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
				<Icon name="warning" size={20} className="text-red-400 shrink-0 mt-0.5" />
				<div class="space-y-1 text-xs text-[#EAE6DF]">
					<p class="font-medium text-red-200">
						Anda akan menghapus catatan {targetDebtToDelete?.type === 'RECEIVABLE'
							? 'piutang'
							: 'pinjaman'}
						<strong class="text-white">{targetDebtToDelete?.creditorName}</strong>.
					</p>
					<p class="text-[#8E8B96]">
						Sisa {targetDebtToDelete?.type === 'RECEIVABLE' ? 'piutang' : 'kewajiban'}:
						<strong class="money text-red-300">
							{formatRupiah(targetDebtToDelete?.remainingAmount ?? 0)}
						</strong>. Catatan tidak dapat dihapus jika sudah memiliki riwayat transaksi mutasi
						terkait demi integritas saldo kas.
					</p>
				</div>
			</div>
		</form>
	</ModalDialog>
</div>
