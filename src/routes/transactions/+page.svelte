<script lang="ts">
	import { goto } from '$app/navigation';
	import { Button, Card, Icon, Input, Select } from '#lib/components/atoms';
	import { ModalDialog, PaginationControl, SearchInput } from '#lib/components/molecules';
	import { QuickTransactionModal, TransactionTable } from '#lib/components/organisms';
	import type { TransactionItemView } from '#lib/components/organisms/organisms.types';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	let isTransactionModalOpen = $state(false);
	let selectedTransactionForEdit = $state<TransactionItemView | null>(null);

	let isReceiptModalOpen = $state(false);
	let selectedReceiptUrl = $state<string | null>(null);
	let selectedReceiptDescription = $state<string>('');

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
		<Button variant="primary" onclick={handleOpenAdd} className="text-xs py-2.5">
			<Icon name="add" size={16} />
			<span>Tambah Transaksi Baru</span>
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
					className="py-2.5 text-xs"
				/>
			</div>

			<!-- Type Filter -->
			<div>
				<Select
					id="filter-type"
					bind:value={currentType}
					options={typeFilterOptions}
					onchange={() => applyFilters(1)}
					className="py-2.5 text-xs"
				/>
			</div>

			<!-- Category Filter -->
			<div>
				<Select
					id="filter-category"
					bind:value={currentCategory}
					options={categoryFilterOptions}
					onchange={() => applyFilters(1)}
					className="py-2.5 text-xs"
				/>
			</div>

			<!-- Account Filter -->
			<div>
				<Select
					id="filter-account"
					bind:value={currentAccount}
					options={accountFilterOptions}
					onchange={() => applyFilters(1)}
					className="py-2.5 text-xs"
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
</div>
