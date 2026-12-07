<script lang="ts">
	import { goto } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { Button, Card, CurrencyInput, Icon, Input, Select } from '#lib/components/atoms';
	import { FormField, ModalDialog } from '#lib/components/molecules';
	import { BudgetAllocationGrid } from '#lib/components/organisms';
	import type { BudgetAllocationCardItem } from '#lib/components/organisms/organisms.types';
	import { toast } from '#lib/stores/toast';
	import { validateFieldValue } from '#lib/utils/validation';
	import { createBudgetAllocationSchema } from '#lib/modules/financial/validator';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	let isSetModalOpen = $state(false);
	let isPeriodModalOpen = $state(false);
	let isDeleteModalOpen = $state(false);
	let isSubmitting = $state(false);

	// Form State for Set Allocation
	let selectedCategoryId = $state('');
	let allocatedAmountInput = $state('');
	let amountError = $state('');
	let targetAllocationToEdit = $state<BudgetAllocationCardItem | null>(null);

	// Delete Target State
	let targetAllocationToDelete = $state<BudgetAllocationCardItem | null>(null);

	// Form State for Period & Auto-Sweep
	let mainPeriodKey = $state('');
	let periodKeyInput = $state('');
	let periodTargetIncomeFix = $state('');
	let periodTargetIncomePot = $state('');
	let selectedAutoSweepAccountId = $state('');

	function syncPeriodFormWithData(): void {
		mainPeriodKey = data.selectedPeriodKey;
		periodKeyInput = data.selectedPeriodKey;
		if (data.currentPeriod) {
			periodTargetIncomeFix = String(data.currentPeriod.targetIncomeFix);
			periodTargetIncomePot = String(data.currentPeriod.targetIncomePot);
			selectedAutoSweepAccountId = data.currentPeriod.autoSweepAccountId || '';
		} else {
			periodTargetIncomeFix = '0';
			periodTargetIncomePot = '0';
			selectedAutoSweepAccountId = '';
		}
	}

	$effect.pre(() => {
		syncPeriodFormWithData();
	});

	function handleMainPeriodChange(): void {
		if (mainPeriodKey) {
			goto(`/budgets?period=${mainPeriodKey}`);
		}
	}

	function openPeriodDialog(): void {
		syncPeriodFormWithData();
		isPeriodModalOpen = true;
	}

	function handlePeriodKeyChange(event: Event): void {
		const targetElement = event.currentTarget as HTMLInputElement;
		const chosenKey = targetElement.value;
		periodKeyInput = chosenKey;

		const matchedPeriod = data.allPeriods.find((period) => period.periodKey === chosenKey);
		if (matchedPeriod) {
			periodTargetIncomeFix = String(matchedPeriod.targetIncomeFix);
			periodTargetIncomePot = String(matchedPeriod.targetIncomePot);
			selectedAutoSweepAccountId = matchedPeriod.autoSweepAccountId || '';
		} else {
			periodTargetIncomeFix = '0';
			periodTargetIncomePot = '0';
			selectedAutoSweepAccountId = '';
		}
	}

	const currentSweepTargetAccount = $derived(
		data.currentPeriod?.autoSweepAccountId
			? data.financialAccounts.find(
					(account) => account.id === data.currentPeriod?.autoSweepAccountId
				) || null
			: null
	);

	// Filter categories that have already been budgeted for the currently selected period
	const budgetedCategoryIds = $derived(new Set(data.allocations.map((alloc) => alloc.categoryId)));

	const availableCategories = $derived(
		data.categories.filter((categoryItem) => {
			if (targetAllocationToEdit && categoryItem.id === targetAllocationToEdit.categoryId) {
				return true;
			}
			return !budgetedCategoryIds.has(categoryItem.id);
		})
	);

	const categoryDropdownOptions = $derived(
		availableCategories.map((categoryItem) => ({
			value: categoryItem.id,
			label: `${categoryItem.name} (${categoryItem.categoryType === 'MANDATORY' ? 'Pos Wajib' : 'Pos Opsional'})`
		}))
	);

	$effect(() => {
		if (!targetAllocationToEdit) {
			const isCurrentAvailable = availableCategories.some((cat) => cat.id === selectedCategoryId);
			if (!isCurrentAvailable) {
				selectedCategoryId = availableCategories[0]?.id || '';
			}
		}
	});

	function validateAllocationRealtime(): void {
		amountError = validateFieldValue(
			createBudgetAllocationSchema,
			'allocatedAmount',
			allocatedAmountInput
		);
	}

	function formatRupiah(numericAmount: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}).format(numericAmount);
	}

	function openAddAllocationDialog(): void {
		targetAllocationToEdit = null;
		amountError = '';
		allocatedAmountInput = '';
		selectedCategoryId = availableCategories[0]?.id || '';
		isSetModalOpen = true;
	}

	function openEditAllocationDialog(allocationItem: BudgetAllocationCardItem): void {
		targetAllocationToEdit = allocationItem;
		selectedCategoryId = allocationItem.categoryId;
		allocatedAmountInput = String(allocationItem.allocatedAmount);
		amountError = '';
		isSetModalOpen = true;
	}

	function closeSetModal(): void {
		isSetModalOpen = false;
		targetAllocationToEdit = null;
		allocatedAmountInput = '';
		amountError = '';
	}

	function openDeleteAllocationDialog(allocationItem: BudgetAllocationCardItem): void {
		targetAllocationToDelete = allocationItem;
		isDeleteModalOpen = true;
	}

	const formattedAllocations = $derived(
		data.allocations.map((alloc) => ({
			id: alloc.id,
			categoryId: alloc.categoryId,
			categoryName: alloc.category?.name || 'Kategori',
			categoryType: alloc.category?.categoryType || 'MANDATORY',
			iconName: alloc.category?.iconName || 'category',
			colorHex: alloc.category?.colorHex || '#C9A96A',
			allocatedAmount: alloc.allocatedAmount,
			spentAmount: alloc.spentAmount || 0
		}))
	);

	const isSurplus = $derived(data.summary.netAllocationBalance >= 0);
	const absBalance = $derived(Math.abs(data.summary.netAllocationBalance));
	const isFundedByOperatingCash = $derived(
		!isSurplus && data.summary.liquidOperatingCash >= data.summary.totalAllocated
	);
	const spentPercentage = $derived(
		data.summary.totalAllocated > 0
			? Math.round((data.summary.totalSpentInAllocations / data.summary.totalAllocated) * 100)
			: 0
	);
	const percentageOfTarget = $derived(
		data.summary.totalTargetIncome > 0
			? Math.round((data.summary.realizedIncome / data.summary.totalTargetIncome) * 100)
			: 0
	);
</script>

<div class="space-y-6">
	<!-- Header -->
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-3 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Alokasi Anggaran Bulanan
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Kelola plafon belanja berbasis realisasi kas nyata, pantau proyeksi pemasukan, serta
				konfigurasikan rekening auto-sweep sisa kuota.
			</p>
		</div>

		<Button
			variant="primary"
			onclick={openAddAllocationDialog}
			className="text-xs py-2.5 px-4 shadow-sm shrink-0"
		>
			<Icon name="add" size={16} />
			<span>Atur Kuota Pos</span>
		</Button>
	</div>

	<!-- Period Selector & Configuration Toolbar -->
	<div
		class="flex flex-col justify-between gap-3.5 rounded-2xl border border-white/[0.08] bg-[#141419] p-3.5 shadow-sm sm:flex-row sm:items-center sm:p-4"
	>
		<div class="flex min-w-0 items-center gap-3">
			<div
				class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C9A96A]/20 bg-[#C9A96A]/10 text-[#DFC18A]"
			>
				<Icon name="calendar_month" size={20} />
			</div>
			<div class="min-w-0 flex-1">
				<div class="text-[10px] font-bold tracking-wider text-[#8E8B96] uppercase">
					Periode Anggaran Aktif
				</div>
				<div class="mt-1 flex flex-wrap items-center gap-2">
					<Input
						id="budget-period"
						type="month"
						bind:value={mainPeriodKey}
						oninput={handleMainPeriodChange}
						onchange={handleMainPeriodChange}
						className="w-40 text-xs bg-black/40 border-white/10"
					/>
					{#if data.currentPeriod}
						<span
							class="inline-flex items-center gap-1 rounded-full border border-[#C9A96A]/30 bg-[#C9A96A]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#DFC18A]"
						>
							<Icon name="check" size={12} />
							<span>Terkonfigurasi</span>
						</span>
					{:else}
						<span
							class="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-[#8E8B96]"
						>
							<Icon name="schedule" size={12} />
							<span>Belum Dikonfigurasi</span>
						</span>
					{/if}
				</div>
			</div>
		</div>

		<div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
			{#if !data.currentPeriod && data.allPeriods && data.allPeriods.length > 0}
				<form
					method="POST"
					action="?/copyFromPreviousPeriod"
					use:enhance={() => {
						isSubmitting = true;
						return async ({ result, update }) => {
							await update();
							isSubmitting = false;
							if (result.type === 'success') {
								const successData = result.data as { copiedMessage?: string } | undefined;
								toast.success(
									successData?.copiedMessage || 'Berhasil menyalin anggaran dari bulan lalu.',
									'Anggaran Disalin'
								);
							} else if (result.type === 'failure') {
								const failureData = result.data as { errorMessage?: string } | undefined;
								toast.error(
									failureData?.errorMessage || 'Gagal menyalin anggaran.',
									'Gagal Menyalin'
								);
							}
						};
					}}
					class="w-full sm:w-auto"
				>
					<input type="hidden" name="targetPeriodKey" value={data.selectedPeriodKey} />
					<Button
						type="submit"
						variant="primary"
						isLoading={isSubmitting}
						loadingText="Menyalin..."
						className="text-xs py-2 px-3.5 gap-1.5 w-full sm:w-auto justify-center"
					>
						<Icon name="content_copy" size={15} />
						<span>Salin dari Bulan Lalu</span>
					</Button>
				</form>
			{/if}

			<Button
				variant="secondary"
				onclick={openPeriodDialog}
				className="text-xs py-2 px-3.5 gap-1.5 w-full sm:w-auto justify-center shrink-0 border-white/10 hover:border-white/20"
			>
				<Icon name="tune" size={15} />
				<span>Proyeksi & Auto-Sweep</span>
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

	{#if form?.copiedMessage}
		<div
			class="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-xs text-emerald-300"
		>
			<Icon name="check_circle" size={18} className="text-emerald-400" />
			<span>{form.copiedMessage}</span>
		</div>
	{/if}

	<!-- 3 Cashflow Pillars: Pendapatan Riil, Alokasi Belanja, & Status Neraca Periode -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
		<!-- Pilar 1: Pendapatan Riil (Kas Masuk) -->
		<Card className="p-5 flex flex-col justify-between">
			<div>
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
						Pendapatan Riil
					</span>
					<div
						class="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400"
					>
						<Icon name="payments" size={16} />
					</div>
				</div>
				<div class="money mt-2 font-display text-2xl font-semibold text-emerald-400 sm:text-3xl">
					{formatRupiah(data.summary.realizedIncome)}
				</div>
			</div>
			<div
				class="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-2 text-xs text-[#8E8B96]"
			>
				{#if data.summary.totalTargetIncome > 0}
					<span>
						Target: <span class="money">{formatRupiah(data.summary.totalTargetIncome)}</span>
					</span>
					<span
						class="font-medium {percentageOfTarget >= 100 ? 'text-emerald-400' : 'text-[#DFC18A]'}"
					>
						{percentageOfTarget}%
					</span>
				{:else}
					<span>Total uang masuk tercatat periode ini</span>
				{/if}
			</div>
		</Card>

		<!-- Pilar 2: Total Kuota Alokasi (Rencana Belanja) -->
		<Card className="p-5 flex flex-col justify-between">
			<div>
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold tracking-wider text-[#8E8B96] uppercase">
						Total Kuota Alokasi
					</span>
					<div
						class="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C9A96A]/10 text-[#DFC18A]"
					>
						<Icon name="pie_chart" size={16} />
					</div>
				</div>
				<div class="money mt-2 font-display text-2xl font-semibold text-[#DFC18A] sm:text-3xl">
					{formatRupiah(data.summary.totalAllocated)}
				</div>
			</div>
			<div
				class="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-2 text-xs text-[#8E8B96]"
			>
				<span>
					Realisasi: <strong class="money text-[#F2F0EA]">
						{formatRupiah(data.summary.totalSpentInAllocations)}
					</strong>
				</span>
				<span class="font-medium {spentPercentage >= 100 ? 'text-rose-400' : 'text-[#8E8B96]'}">
					{spentPercentage}% terpakai
				</span>
			</div>
		</Card>

		<!-- Pilar 3: Status Neraca & Keseimbangan Kas (Adaptive Card) -->
		<Card
			className="p-5 flex flex-col justify-between {isSurplus
				? 'border-emerald-500/20 bg-gradient-to-b from-[#181E1B] to-[#141419]'
				: isFundedByOperatingCash
					? 'border-[#C9A96A]/25 bg-gradient-to-b from-[#211E15] to-[#141419]'
					: 'border-amber-500/25 bg-gradient-to-b from-[#211C15] to-[#141419]'}"
		>
			<div>
				<div class="flex items-center justify-between">
					<span
						class="text-xs font-semibold tracking-wider {isSurplus
							? 'text-emerald-400/90'
							: isFundedByOperatingCash
								? 'text-[#DFC18A]'
								: 'text-amber-400/90'} uppercase"
					>
						{isSurplus
							? 'Surplus Dana Alokasi'
							: isFundedByOperatingCash
								? 'Terdanai Kas Operasional'
								: 'Alokasi Melebihi Total Kas'}
					</span>
					<span
						class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold {isSurplus
							? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
							: isFundedByOperatingCash
								? 'border border-[#C9A96A]/30 bg-[#C9A96A]/15 text-[#DFC18A]'
								: 'border border-amber-500/30 bg-amber-500/15 text-amber-400'}"
					>
						<Icon
							name={isSurplus
								? 'check_circle'
								: isFundedByOperatingCash
									? 'account_balance_wallet'
									: 'info'}
							size={12}
						/>
						<span>
							{isSurplus
								? 'Terdanai Penuh'
								: isFundedByOperatingCash
									? 'Kas Berjalan Aman'
									: 'Didanai Saldo Rekening'}
						</span>
					</span>
				</div>
				<div
					class="money mt-2 font-display text-2xl font-semibold sm:text-3xl {isSurplus
						? 'text-[#F2F0EA]'
						: isFundedByOperatingCash
							? 'text-[#DFC18A]'
							: 'text-amber-300'}"
				>
					{isSurplus ? `+${formatRupiah(absBalance)}` : `-${formatRupiah(absBalance)}`}
				</div>
			</div>
			<div
				class="mt-3 text-xs {isSurplus
					? 'text-emerald-300/70'
					: isFundedByOperatingCash
						? 'text-[#DFC18A]/80'
						: 'text-amber-300/80'} border-t border-white/[0.05] pt-2"
			>
				{#if isSurplus}
					<span>Kas masuk mencukupi seluruh kuota & siap ditabung</span>
				{:else if isFundedByOperatingCash}
					<span>
						Didukung <span class="money">{formatRupiah(data.summary.liquidOperatingCash)}</span> saldo kas operasional saat ini
					</span>
				{:else}
					<span>Kekurangan didukung oleh akumulasi saldo rekening</span>
				{/if}
			</div>
		</Card>
	</div>

	<!-- Contextual Financial Advisory Banners (Bila Defisit Rencana atau Defisit Arus Kas) -->
	{#if data.summary.netAllocationBalance < 0}
		<div
			class="flex items-start gap-3 rounded-2xl border {isFundedByOperatingCash
				? 'border-[#C9A96A]/30 bg-[#C9A96A]/10 text-[#DFC18A]'
				: 'border-amber-500/30 bg-amber-500/10 text-amber-200'} p-4 text-xs leading-relaxed"
		>
			<div
				class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl {isFundedByOperatingCash
					? 'bg-[#C9A96A]/20 text-[#DFC18A]'
					: 'bg-amber-500/20 text-amber-300'}"
			>
				<Icon
					name={isFundedByOperatingCash ? 'account_balance_wallet' : 'account_balance'}
					size={18}
				/>
			</div>
			<div class="min-w-0 flex-1 space-y-1">
				<p class="font-semibold {isFundedByOperatingCash ? 'text-[#F2F0EA]' : 'text-amber-100'}">
					{#if isFundedByOperatingCash}
						Kondisi Anggaran: Didanai Penuh oleh Saldo Kas Operasional (<span class="money"
							>{formatRupiah(data.summary.liquidOperatingCash)}</span
						>)
					{:else}
						Kondisi Neraca: Rencana Alokasi Belanja Melebihi Kas Masuk (<span class="money"
							>-{formatRupiah(absBalance)}</span
						>)
					{/if}
				</p>
				<p class={isFundedByOperatingCash ? 'text-[#DFC18A]/90' : 'text-amber-200/80'}>
					{#if isFundedByOperatingCash}
						Total rencana belanja bulan ini (<span class="money"
							>{formatRupiah(data.summary.totalAllocated)}</span
						>) sementara didukung penuh oleh akumulasi saldo di dompet & rekening operasional Anda (<span
							class="money">{formatRupiah(data.summary.liquidOperatingCash)}</span
						>). Ketika pemasukan baru periode ini dicatatkan, posisi neraca akan otomatis beralih
						menjadi surplus kas masuk.
					{:else}
						Total rencana kuota belanja Anda saat ini lebih besar daripada pemasukan riil yang sudah
						diterima bulan ini. Kekurangan didanai oleh akumulasi saldo rekening berjalan Anda (<span
							class="money">{formatRupiah(data.summary.liquidOperatingCash)}</span
						>). Bila seluruh pendapatan bulan ini belum cair, kondisi ini akan berangsur surplus
						seiring tercatatnya transaksi pemasukan baru.
					{/if}
				</p>
			</div>
		</div>
	{/if}

	{#if data.summary.cashflowBalance < 0}
		<div
			class="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs leading-relaxed text-rose-200"
		>
			<div
				class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300"
			>
				<Icon name="trending_down" size={18} />
			</div>
			<div class="min-w-0 flex-1 space-y-1">
				<p class="font-semibold text-rose-100">
					Peringatan Arus Kas Riil: Pengeluaran Melampaui Kas Masuk (<span class="money"
						>-{formatRupiah(Math.abs(data.summary.cashflowBalance))}</span
					>)
				</p>
				<p class="text-rose-200/80">
					Realisasi belanja kas keluar bulan ini (<span class="money"
						>{formatRupiah(data.summary.realizedExpense)}</span
					>) sudah melebihi uang masuk yang diterima (<span class="money"
						>{formatRupiah(data.summary.realizedIncome)}</span
					>). Saldo kas bersih operasional Anda berkurang bulan ini.
				</p>
			</div>
		</div>
	{/if}

	<!-- Allocations Grid Component -->
	<Card className="p-5">
		<div class="mb-4 flex items-center justify-between">
			<h3 class="flex items-center gap-2 font-display text-base font-semibold text-[#F2F0EA]">
				<Icon name="pie_chart" size={18} className="text-[#C9A96A]" />
				<span>Pos Anggaran Bulan {data.selectedPeriodKey}</span>
			</h3>
			<span class="text-xs text-[#8E8B96]">Batas Kuota vs Realisasi</span>
		</div>

		{#if data.allocations.length === 0}
			<div class="flex flex-col items-center justify-center py-10 text-center">
				<div
					class="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C9A96A]/20 bg-[#C9A96A]/10 text-[#DFC18A]"
				>
					<Icon name="pie_chart" size={24} />
				</div>
				<h4 class="mt-3 text-sm font-semibold text-[#F2F0EA]">
					Belum Ada Alokasi Anggaran untuk Bulan {data.selectedPeriodKey}
				</h4>
				<p class="mt-1 max-w-sm text-xs text-[#8E8B96]">
					Tentukan proyeksi pemasukan atau langsung atur kuota pos belanja untuk mengontrol
					pengeluaran di bulan ini.
				</p>
				<div class="mt-4 flex flex-wrap items-center justify-center gap-2">
					{#if data.allPeriods && data.allPeriods.length > 0}
						<form
							method="POST"
							action="?/copyFromPreviousPeriod"
							use:enhance={() => {
								isSubmitting = true;
								return async ({ result, update }) => {
									await update();
									isSubmitting = false;
									if (result.type === 'success') {
										const successData = result.data as { copiedMessage?: string } | undefined;
										toast.success(
											successData?.copiedMessage || 'Berhasil menyalin anggaran dari bulan lalu.',
											'Anggaran Disalin'
										);
									} else if (result.type === 'failure') {
										const failureData = result.data as { errorMessage?: string } | undefined;
										toast.error(
											failureData?.errorMessage || 'Gagal menyalin anggaran.',
											'Gagal Menyalin'
										);
									}
								};
							}}
						>
							<input type="hidden" name="targetPeriodKey" value={data.selectedPeriodKey} />
							<Button
								type="submit"
								variant="primary"
								isLoading={isSubmitting}
								loadingText="Menyalin..."
								className="text-xs py-2 gap-1.5"
							>
								<Icon name="content_copy" size={15} />
								<span>Salin dari Bulan Lalu</span>
							</Button>
						</form>
					{/if}

					<Button variant="secondary" onclick={openPeriodDialog} className="text-xs py-2">
						<Icon name="tune" size={15} />
						<span>Proyeksi & Auto-Sweep</span>
					</Button>
					<Button
						variant={data.allPeriods && data.allPeriods.length > 0 ? 'secondary' : 'primary'}
						onclick={openAddAllocationDialog}
						className="text-xs py-2"
					>
						<Icon name="add" size={15} />
						<span>Atur Kuota Manual</span>
					</Button>
				</div>
			</div>
		{:else}
			<BudgetAllocationGrid
				allocations={formattedAllocations}
				autoSweepTargetAccountName={currentSweepTargetAccount?.name || null}
				oneditallocation={openEditAllocationDialog}
				ondeleteallocation={openDeleteAllocationDialog}
			/>
		{/if}
	</Card>

	<!-- Modal: Set / Adjust Allocation -->
	<ModalDialog
		isOpen={isSetModalOpen}
		title={targetAllocationToEdit
			? `Ubah Kuota: ${targetAllocationToEdit.categoryName}`
			: 'Atur Kuota Pos Anggaran'}
		onclose={closeSetModal}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={closeSetModal}>Batal</Button>
			<Button
				type="submit"
				form="set-allocation-form"
				variant="primary"
				disabled={isSubmitting ||
					!!amountError ||
					(!targetAllocationToEdit && availableCategories.length === 0)}
				isLoading={isSubmitting}
				loadingText="Menyimpan..."
			>
				<Icon name="check" size={16} />
				<span>{targetAllocationToEdit ? 'Perbarui Kuota' : 'Simpan Kuota'}</span>
			</Button>
		{/snippet}

		<form
			id="set-allocation-form"
			method="POST"
			action="?/setAllocation"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Kuota pos anggaran berhasil disimpan.', 'Anggaran Tersimpan');
						closeSetModal();
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal menyimpan kuota anggaran.',
							'Alokasi Gagal'
						);
					}
				};
			}}
			class="space-y-4"
		>
			<input
				type="hidden"
				name="periodId"
				value={data.currentPeriod?.id || data.selectedPeriodKey}
			/>

			{#if !targetAllocationToEdit && availableCategories.length === 0}
				<div
					class="flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3.5 text-xs text-amber-300"
				>
					<Icon name="info" size={18} className="text-amber-400 shrink-0" />
					<span>
						Semua kategori pos pengeluaran sudah memiliki alokasi anggaran pada bulan {data.selectedPeriodKey}.
					</span>
				</div>
			{/if}

			<FormField label="Pilih Kategori Pos" htmlFor="alloc-category" required={true}>
				{#if targetAllocationToEdit}
					<input type="hidden" name="categoryId" value={targetAllocationToEdit.categoryId} />
					<Input
						id="alloc-category"
						type="text"
						value="{targetAllocationToEdit.categoryName} ({targetAllocationToEdit.categoryType ===
						'MANDATORY'
							? 'Pos Wajib'
							: 'Pos Opsional'})"
						disabled={true}
						className="cursor-not-allowed opacity-80"
					/>
				{:else}
					<Select
						id="alloc-category"
						name="categoryId"
						bind:value={selectedCategoryId}
						disabled={availableCategories.length === 0}
						options={categoryDropdownOptions.length > 0
							? categoryDropdownOptions
							: [{ value: '', label: 'Tidak ada kategori tersedia' }]}
					/>
				{/if}
			</FormField>

			<FormField label="Nominal Kuota Bulanan" htmlFor="alloc-amount" required={true}>
				<CurrencyInput
					id="alloc-amount"
					name="allocatedAmount"
					placeholder="1.500.000"
					bind:value={allocatedAmountInput}
					required={true}
					errorMessage={amountError}
					oninput={validateAllocationRealtime}
					onblur={validateAllocationRealtime}
				/>
			</FormField>
		</form>
	</ModalDialog>

	<!-- Modal: Create / Update Period Target & Auto-Sweep -->
	<ModalDialog
		isOpen={isPeriodModalOpen}
		title="Konfigurasi Proyeksi & Auto-Sweep"
		onclose={() => (isPeriodModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isPeriodModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="period-form"
				variant="primary"
				disabled={isSubmitting}
				isLoading={isSubmitting}
				loadingText="Menyimpan..."
			>
				<Icon name="check" size={16} />
				<span>Simpan Konfigurasi</span>
			</Button>
		{/snippet}

		<form
			id="period-form"
			method="POST"
			action="?/createPeriod"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success(
							'Konfigurasi target dan auto-sweep berhasil disimpan.',
							'Proyeksi Diperbarui'
						);
						isPeriodModalOpen = false;
						if (periodKeyInput !== data.selectedPeriodKey) {
							goto(`/budgets?period=${periodKeyInput}`);
						}
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal menyimpan konfigurasi.',
							'Pembaruan Gagal'
						);
					}
				};
			}}
			class="space-y-4"
		>
			<FormField
				label="Periode Anggaran (YYYY-MM)"
				htmlFor="target-period-key"
				required={true}
				helperText="Pilih bulan untuk melihat atau mengonfigurasi alokasi anggaran."
			>
				<Input
					id="target-period-key"
					name="periodKey"
					type="month"
					bind:value={periodKeyInput}
					oninput={handlePeriodKeyChange}
					required={true}
				/>
			</FormField>

			<div
				class="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-[11px] leading-relaxed text-[#8E8B96]"
			>
				<strong class="text-[#DFC18A]">Catatan Proyeksi:</strong> Target pemasukan di bawah berfungsi
				sebagai tolok ukur (benchmark). Perhitungan neraca dashboard budgeting diprioritaskan otomatis
				berdasarkan kas riil yang masuk.
			</div>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
				<FormField label="Pemasukan Tetap (Gaji)" htmlFor="target-income-fix" required={true}>
					<CurrencyInput
						id="target-income-fix"
						name="targetIncomeFix"
						placeholder="0"
						bind:value={periodTargetIncomeFix}
						required={true}
					/>
				</FormField>

				<FormField
					label="Pemasukan Potensi (Freelance)"
					htmlFor="target-income-pot"
					required={true}
				>
					<CurrencyInput
						id="target-income-pot"
						name="targetIncomePot"
						placeholder="0"
						bind:value={periodTargetIncomePot}
						required={true}
					/>
				</FormField>
			</div>

			<!-- Rekening Tujuan Auto-Sweep -->
			<FormField
				label="Rekening Tujuan Auto-Sweep"
				htmlFor="target-auto-sweep-account"
				helperText="Sisa kuota anggaran bulanan yang belum terpakai akan otomatis dipindahkan ke rekening ini pada penutupan buku."
			>
				<Select
					id="target-auto-sweep-account"
					name="autoSweepAccountId"
					bind:value={selectedAutoSweepAccountId}
					options={[
						{ value: '', label: 'Nonaktifkan Auto-Sweep' },
						...data.financialAccounts.map((account) => ({
							value: account.id,
							label: `${account.name} (${account.type === 'SAVINGS' ? 'Tabungan' : 'Rekening Biasa'})`
						}))
					]}
				/>
			</FormField>
		</form>
	</ModalDialog>

	<!-- Delete Allocation Confirmation Modal -->
	<ModalDialog
		isOpen={isDeleteModalOpen}
		title="Hapus Kuota Anggaran?"
		onclose={() => (isDeleteModalOpen = false)}
	>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (isDeleteModalOpen = false)}>Batal</Button>
			<Button
				type="submit"
				form="delete-allocation-form"
				variant="danger"
				isLoading={isSubmitting}
				loadingText="Menghapus..."
			>
				<Icon name="delete" size={16} />
				<span>Ya, Hapus Kuota</span>
			</Button>
		{/snippet}

		<form
			id="delete-allocation-form"
			method="POST"
			action="?/deleteAllocation"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'success') {
						toast.success('Kuota anggaran berhasil dihapus.', 'Alokasi Dihapus');
						isDeleteModalOpen = false;
						targetAllocationToDelete = null;
					} else if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Gagal menghapus alokasi anggaran.',
							'Penghapusan Gagal'
						);
					}
				};
			}}
			class="space-y-3"
		>
			<input type="hidden" name="allocationId" value={targetAllocationToDelete?.id || ''} />

			<div class="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
				<Icon name="warning" size={20} className="text-red-400 shrink-0 mt-0.5" />
				<div class="space-y-1 text-xs text-[#EAE6DF]">
					<p class="font-medium text-red-200">
						Anda akan menghapus alokasi anggaran untuk kategori <strong class="text-white">
							{targetAllocationToDelete?.categoryName}
						</strong>.
					</p>
					<p class="text-[#8E8B96]">
						Batas kuota saat ini: <strong class="money text-[#DFC18A]">
							{formatRupiah(targetAllocationToDelete?.allocatedAmount ?? 0)}
						</strong>. Kategori tidak akan dihapus, hanya kuota alokasi periode ini yang akan
						direset.
					</p>
				</div>
			</div>
		</form>
	</ModalDialog>
</div>
