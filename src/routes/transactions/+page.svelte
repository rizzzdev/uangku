<script lang="ts">
	import { invalidateAll, goto } from '$app/navigation';
	import { Badge, Button, Card, Icon, Input, Select } from '#lib/components/atoms';
	import { ModalDialog, PaginationControl, SearchInput } from '#lib/components/molecules';
	import { QuickTransactionModal, TransactionTable } from '#lib/components/organisms';
	import { toast } from '#lib/stores/toast';
	import type { TransactionItemView } from '#lib/components/organisms/organisms.types';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	let isTransactionModalOpen = $state(false);
	let selectedTransactionForEdit = $state<TransactionItemView | null>(null);

	let isReceiptModalOpen = $state(false);
	let selectedReceiptUrl = $state<string | null>(null);
	let selectedReceiptDescription = $state<string>('');

	// CSV Importer Modal State
	let isCsvModalOpen = $state(false);
	let csvTextInput = $state('');
	let csvTargetAccountId = $state('');
	let isPreviewingCsv = $state(false);
	let isCommittingCsv = $state(false);
	let csvCandidates = $state<
		Array<{
			rowIndex: number;
			transactionDate: string;
			type: 'INCOME' | 'EXPENSE';
			amount: number;
			description: string;
			suggestedCategoryId: string | null;
			isDuplicate: boolean;
			selected: boolean;
		}>
	>([]);

	$effect(() => {
		if (!csvTargetAccountId && data.financialAccounts.length > 0) {
			csvTargetAccountId = data.financialAccounts[0].id;
		}
	});

	async function handleCsvFileSelect(event: Event): Promise<void> {
		const inputEl = event.currentTarget as HTMLInputElement;
		const file = inputEl.files?.[0];
		if (!file) return;
		csvTextInput = await file.text();
		await previewCsvImport();
	}

	async function previewCsvImport(): Promise<void> {
		if (!csvTextInput.trim()) return;
		isPreviewingCsv = true;
		try {
			const resp = await fetch('/api/import/csv/preview', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ csvText: csvTextInput })
			});
			if (resp.ok) {
				const json = (await resp.json()) as {
					candidates: Array<{
						rowIndex: number;
						transactionDate: string;
						type: 'INCOME' | 'EXPENSE';
						amount: number;
						description: string;
						suggestedCategoryId: string | null;
						isDuplicate: boolean;
					}>;
				};
				csvCandidates = json.candidates.map((c) => ({ ...c, selected: !c.isDuplicate }));
			} else {
				toast.error('Gagal membaca format CSV.', 'Impor CSV');
			}
		} finally {
			isPreviewingCsv = false;
		}
	}

	async function commitCsvImport(): Promise<void> {
		const selectedItems = csvCandidates.filter((c) => c.selected);
		if (!csvTargetAccountId || selectedItems.length === 0) return;
		isCommittingCsv = true;
		try {
			const resp = await fetch('/api/import/csv/commit', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					accountId: csvTargetAccountId,
					items: selectedItems.map((item) => ({
						transactionDate: item.transactionDate,
						type: item.type,
						amount: item.amount,
						description: item.description,
						categoryId: item.suggestedCategoryId
					}))
				})
			});
			if (resp.ok) {
				const resJson = (await resp.json()) as { importedCount: number };
				toast.success(`${resJson.importedCount} transaksi berhasil diimpor.`, 'Impor Sukses');
				isCsvModalOpen = false;
				csvCandidates = [];
				csvTextInput = '';
				await invalidateAll();
			}
		} finally {
			isCommittingCsv = false;
		}
	}

	const exportCsvUrl = $derived.by(() => {
		const params = new URLSearchParams();
		params.set('format', 'csv');
		if (currentMonth) params.set('month', currentMonth);
		if (currentType && currentType !== 'ALL') params.set('type', currentType);
		if (currentCategory && currentCategory !== 'ALL') params.set('categoryId', currentCategory);
		if (currentAccount && currentAccount !== 'ALL') params.set('accountId', currentAccount);
		if (currentQuery) params.set('q', currentQuery);
		return `/api/export/transactions?${params.toString()}`;
	});

	function handleOpenAdd(): void {
		selectedTransactionForEdit = null;
		isTransactionModalOpen = true;
	}

	function handleOpenEdit(transactionItem: TransactionItemView): void {
		selectedTransactionForEdit = transactionItem;
		isTransactionModalOpen = true;
	}

	function handleCloseTransactionModal(): void {
		isTransactionModalOpen = false;
		selectedTransactionForEdit = null;
	}

	function handleViewReceipt(receiptUrl: string, transactionDescription: string): void {
		selectedReceiptUrl = receiptUrl;
		selectedReceiptDescription = transactionDescription;
		isReceiptModalOpen = true;
	}

	function handleCloseReceiptModal(): void {
		isReceiptModalOpen = false;
		selectedReceiptUrl = null;
		selectedReceiptDescription = '';
	}

	// Filter state
	let currentMonth = $state('');
	let currentType = $state('ALL');
	let currentCategory = $state('ALL');
	let currentAccount = $state('ALL');
	let currentQuery = $state('');

	$effect.pre(() => {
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
		if (currentCategory && currentCategory !== 'ALL')
			searchParameters.set('categoryId', currentCategory);
		if (currentAccount && currentAccount !== 'ALL')
			searchParameters.set('accountId', currentAccount);
		if (currentQuery) searchParameters.set('q', currentQuery);
		if (pageNumber > 1) searchParameters.set('page', String(pageNumber));

		goto(`/transactions?${searchParameters.toString()}`);
	}

	const formattedTransactions = $derived(
		data.transactionsData.data.map((transactionItem) => ({
			id: transactionItem.id,
			type: transactionItem.type,
			amount: transactionItem.amount,
			transactionDate: transactionItem.transactionDate.toISOString(),
			description: transactionItem.description,
			accountId: transactionItem.accountId,
			toAccountId: transactionItem.toAccountId,
			categoryId: transactionItem.categoryId,
			debtRecordId: transactionItem.debtRecordId,
			accountName: transactionItem.account?.name || 'Rekening',
			categoryName: transactionItem.category?.name,
			receiptPath: transactionItem.receiptPath
		}))
	);

	const typeFilterOptions = [
		{ value: 'ALL', label: 'Semua Tipe Transaksi' },
		{ value: 'INCOME', label: 'Pemasukan' },
		{ value: 'EXPENSE', label: 'Pengeluaran' },
		{ value: 'TRANSFER', label: 'Transfer Saldo' },
		{ value: 'DEBT_PAYMENT', label: 'Cicilan Utang' },
		{ value: 'RECEIVABLE_DISBURSEMENT', label: 'Beri Piutang' },
		{ value: 'RECEIVABLE_PAYMENT', label: 'Terima Piutang' }
	];

	const categoryFilterOptions = $derived([
		{ value: 'ALL', label: 'Semua Kategori' },
		...data.budgetCategories.map((categoryItem) => ({
			value: categoryItem.id,
			label: categoryItem.name
		}))
	]);

	const accountFilterOptions = $derived([
		{ value: 'ALL', label: 'Semua Rekening' },
		...data.financialAccounts.map((accountItem) => ({
			value: accountItem.id,
			label: accountItem.name
		}))
	]);
</script>

<div class="space-y-6">
	<!-- Header Bar -->
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-2 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Riwayat Transaksi
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Kelola dan pantau seluruh mutasi arus kas, filter berdasarkan kategori, serta unggah bukti
				nota.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<a
				href={exportCsvUrl}
				class="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#17171C] px-3 py-2.5 text-xs font-semibold text-[#F2F0EA] transition-colors hover:bg-white/5"
			>
				<Icon name="download" size={16} />
				<span>Ekspor CSV</span>
			</a>
			<Button variant="secondary" onclick={() => (isCsvModalOpen = true)} className="text-xs py-2.5 gap-1.5">
				<Icon name="upload_file" size={16} />
				<span>Impor Mutasi CSV</span>
			</Button>
			<Button variant="primary" onclick={handleOpenAdd} className="text-xs py-2.5">
				<Icon name="add" size={16} />
				<span>Tambah Transaksi Baru</span>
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

	<!-- Filter & Search Toolbar -->
	<Card className="p-4">
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
					className="text-xs"
				/>
			</div>

			<!-- Type Filter -->
			<div>
				<Select
					id="filter-type"
					bind:value={currentType}
					options={typeFilterOptions}
					onchange={() => applyFilters(1)}
					className="text-xs"
				/>
			</div>

			<!-- Category Filter -->
			<div>
				<Select
					id="filter-category"
					bind:value={currentCategory}
					options={categoryFilterOptions}
					onchange={() => applyFilters(1)}
					className="text-xs"
				/>
			</div>

			<!-- Account Filter -->
			<div>
				<Select
					id="filter-account"
					bind:value={currentAccount}
					options={accountFilterOptions}
					onchange={() => applyFilters(1)}
					className="text-xs"
				/>
			</div>
		</div>
	</Card>

	<!-- Table Card with 4-State UI Matrix -->
	<Card className="p-4 sm:p-5">
		<TransactionTable
			transactions={formattedTransactions}
			onopenadd={handleOpenAdd}
			onedit={handleOpenEdit}
			onviewreceipt={handleViewReceipt}
			ondelete={(transactionId) => {}}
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

	<!-- Add / Edit Transaction Modal -->
	<QuickTransactionModal
		isOpen={isTransactionModalOpen}
		editTransaction={selectedTransactionForEdit}
		accountOptions={data.financialAccounts.map((accountItem) => ({
			value: accountItem.id,
			label: `${accountItem.name} (Rp ${accountItem.balance.toLocaleString('id-ID')})`
		}))}
		categoryOptions={data.budgetCategories.map((categoryItem) => ({
			value: categoryItem.id,
			label: categoryItem.name,
			flowType: categoryItem.flowType
		}))}
		debtOptions={data.debtRecords
			.filter(
				(debtRecordItem) => debtRecordItem.type !== 'RECEIVABLE' && debtRecordItem.status !== 'PAID'
			)
			.map((debtRecordItem) => ({
				value: debtRecordItem.id,
				label: `${debtRecordItem.creditorName} (Sisa: Rp ${debtRecordItem.remainingAmount.toLocaleString('id-ID')})`
			}))}
		receivableOptions={data.debtRecords
			.filter(
				(debtRecordItem) => debtRecordItem.type === 'RECEIVABLE' && debtRecordItem.status !== 'PAID'
			)
			.map((debtRecordItem) => ({
				value: debtRecordItem.id,
				label: `${debtRecordItem.creditorName} (Sisa: Rp ${debtRecordItem.remainingAmount.toLocaleString('id-ID')})`
			}))}
		onclose={handleCloseTransactionModal}
	/>

	<!-- Receipt Image Preview Modal -->
	<ModalDialog
		isOpen={isReceiptModalOpen}
		title="Bukti Struk Transaksi"
		onclose={handleCloseReceiptModal}
		maxWidthClass="max-w-xl"
	>
		<div class="space-y-4 p-4 sm:p-6">
			<div class="flex items-center justify-between">
				<span class="text-xs font-medium text-[#8E8B96]">{selectedReceiptDescription}</span>
				{#if selectedReceiptUrl}
					<a
						href={selectedReceiptUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex items-center gap-1.5 text-xs text-[#DFC18A] hover:underline"
					>
						<Icon name="open_in_new" size={14} />
						<span>Buka Gambar Penuh</span>
					</a>
				{/if}
			</div>

			{#if selectedReceiptUrl}
				<div
					class="flex max-h-[65vh] items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black/40 p-2"
				>
					<img
						src={selectedReceiptUrl}
						alt="Bukti Struk Transaksi"
						class="max-h-[60vh] w-auto max-w-full rounded-lg object-contain shadow-lg"
					/>
				</div>
			{/if}
		</div>
	</ModalDialog>

	<!-- CSV Bank Statement Importer Modal -->
	<ModalDialog
		isOpen={isCsvModalOpen}
		title="Impor Mutasi Bank / E-Wallet (CSV)"
		onclose={() => (isCsvModalOpen = false)}
	>
		<div class="space-y-4">
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<div>
					<label for="csv-target-account" class="mb-1 block text-xs font-medium text-[#8E8B96]">
						Rekening Tujuan Impor
					</label>
					<Select
						id="csv-target-account"
						bind:value={csvTargetAccountId}
						options={data.financialAccounts.map((acc) => ({ value: acc.id, label: acc.name }))}
					/>
				</div>
				<div>
					<label for="csv-file-input" class="mb-1 block text-xs font-medium text-[#8E8B96]">
						Pilih File CSV (Tanggal, Keterangan, Nominal)
					</label>
					<input
						id="csv-file-input"
						type="file"
						accept=".csv,text/csv"
						onchange={handleCsvFileSelect}
						class="w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] p-1.5 text-xs text-[#8E8B96]"
					/>
				</div>
			</div>

			<div>
				<textarea
					bind:value={csvTextInput}
					rows={4}
					placeholder="Atau tempel teks CSV di sini (mis. Tanggal;Keterangan;Nominal)..."
					class="w-full rounded-xl border border-white/10 bg-[#1B1B21] p-2.5 text-xs text-[#F2F0EA] focus:border-[#C9A96A]/50 focus:outline-none"
				></textarea>
				<div class="mt-2 flex justify-end">
					<Button
						type="button"
						variant="secondary"
						onclick={previewCsvImport}
						disabled={isPreviewingCsv || !csvTextInput.trim()}
						className="text-xs"
					>
						Pratinjau &amp; Cek Duplikat
					</Button>
				</div>
			</div>

			{#if csvCandidates.length > 0}
				<div class="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-white/10 p-2.5">
					{#each csvCandidates as candidate, idx (candidate.rowIndex)}
						<label class="flex items-center justify-between gap-2 rounded-lg bg-white/[0.02] p-2 text-xs">
							<div class="flex items-center gap-2 min-w-0">
								<input
									type="checkbox"
									bind:checked={csvCandidates[idx].selected}
									class="accent-[#C9A96A]"
								/>
								<div class="min-w-0">
									<div class="truncate font-medium text-[#F2F0EA]">{candidate.description}</div>
									<div class="text-[10px] text-[#8E8B96]">
										{candidate.transactionDate.slice(0, 10)} &bull; {candidate.type}
									</div>
								</div>
							</div>
							<div class="flex items-center gap-2 shrink-0">
								{#if candidate.isDuplicate}
									<Badge variant="gray" text="Duplikat" />
								{/if}
								<span class="money font-semibold text-[#DFC18A]">
									Rp {candidate.amount.toLocaleString('id-ID')}
								</span>
							</div>
						</label>
					{/each}
				</div>
				<div class="flex justify-end gap-2">
					<Button type="button" variant="secondary" onclick={() => (isCsvModalOpen = false)}>
						Batal
					</Button>
					<Button
						type="button"
						variant="primary"
						onclick={commitCsvImport}
						disabled={isCommittingCsv}
						isLoading={isCommittingCsv}
					>
						Impor {csvCandidates.filter((c) => c.selected).length} Transaksi
					</Button>
				</div>
			{/if}
		</div>
	</ModalDialog>
</div>
