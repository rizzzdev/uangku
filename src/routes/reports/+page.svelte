<script lang="ts">
	import { goto } from '$app/navigation';
	import { Button, Card, Icon, Input } from '#lib/components/atoms';
	import { ReportChartSection } from '#lib/components/organisms';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let selectedPeriod = $state('');
	$effect.pre(() => {
		selectedPeriod = data.selectedPeriodKey;
	});
	let isExporting = $state(false);
	let exportSuccessMessage = $state('');

	function handlePeriodChange(): void {
		goto(`/reports?period=${selectedPeriod}`);
	}

	async function handleExportPdf(): Promise<void> {
		isExporting = true;
		exportSuccessMessage = '';
		try {
			const { downloadMonthlyReportPdf } = await import('#lib/modules/reports/pdf-exporter');
			downloadMonthlyReportPdf({
				periodKey: data.selectedPeriodKey,
				totalIncome: data.totalIncome,
				totalExpense: data.totalExpense,
				categoryBreakdown: data.categoryBreakdown,
				transactions: data.transactions,
				userName: data.currentUserSession?.user.fullName || data.currentUserSession?.user.username
			});
			exportSuccessMessage = `Laporan periode ${data.selectedPeriodKey} berhasil diekspor ke PDF.`;
		} catch (exportError) {
			console.error('Failed to generate PDF:', exportError);
		} finally {
			isExporting = false;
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

	function formatDate(isoDateString: string): string {
		const parsedDate = new Date(isoDateString);
		return parsedDate.toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'short'
		});
	}
</script>

<div class="space-y-6">
	<!-- Header Bar -->
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-2 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Rekapitulasi Laporan Bulanan
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Analisis perbandingan realisasi pengeluaran, rasio tabungan, dan ekspor dokumen keuangan.
			</p>
		</div>

		<div class="flex items-center gap-3">
			<Input
				id="report-period"
				type="month"
				bind:value={selectedPeriod}
				oninput={handlePeriodChange}
				className="w-36 text-xs"
			/>

			<a
				href="/api/export/transactions?format=csv&month={selectedPeriod}"
				class="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#17171C] px-3 py-2.5 text-xs font-semibold text-[#F2F0EA] transition-colors hover:bg-white/5 whitespace-nowrap"
			>
				<Icon name="table_view" size={16} />
				<span>Ekspor CSV</span>
			</a>

			<!-- PDF Export via jspdf Library without native browser print popup -->
			<Button
				variant="primary"
				onclick={handleExportPdf}
				disabled={isExporting}
				isLoading={isExporting}
				loadingText="Mengekspor..."
				className="w-36 sm:w-44 justify-center px-4 text-xs flex items-center gap-1.5 shadow-xs whitespace-nowrap"
			>
				<Icon name="picture_as_pdf" size={16} />
				<span>Ekspor PDF</span>
			</Button>
		</div>
	</div>

	<!-- Notification Banner -->
	{#if exportSuccessMessage}
		<div
			class="animate-in fade-in flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-xs text-emerald-300 duration-200"
		>
			<Icon name="check_circle" size={18} className="text-emerald-400 shrink-0" />
			<span>{exportSuccessMessage}</span>
		</div>
	{/if}

	<!-- Chart & Visual Breakdown Section -->
	<ReportChartSection
		totalIncome={data.totalIncome}
		totalExpense={data.totalExpense}
		categoryBreakdown={data.categoryBreakdown}
	/>

	<!-- Transaction Detail Card for Selected Month -->
	<Card className="p-5">
		<div class="mb-4 flex items-center justify-between">
			<h3 class="flex items-center gap-2 font-display text-sm font-semibold text-[#F2F0EA]">
				<Icon name="receipt_long" size={18} className="text-[#C9A96A]" />
				<span>Rincian Mutasi Periode {data.selectedPeriodKey}</span>
			</h3>
			<span class="text-xs text-[#8E8B96]">{data.transactions.length} Transaksi Tercatat</span>
		</div>

		{#if data.transactions.length === 0}
			<div class="py-8 text-center text-xs text-[#5E5B66]">Tidak ada transaksi pada bulan ini.</div>
		{:else}
			<div class="divide-y divide-white/[0.04]">
				{#each data.transactions as transactionRecord (transactionRecord.id)}
					<div class="flex items-center justify-between gap-3 py-3 text-xs">
						<div class="flex min-w-0 items-center gap-3">
							<div
								class="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-white/5 text-[#8E8B96]"
							>
								<Icon
									name={transactionRecord.type === 'INCOME'
										? 'arrow_downward'
										: transactionRecord.type === 'EXPENSE'
											? 'arrow_upward'
											: transactionRecord.type === 'RECEIVABLE_DISBURSEMENT'
												? 'call_made'
												: transactionRecord.type === 'RECEIVABLE_PAYMENT'
													? 'call_received'
													: transactionRecord.type === 'DEBT_PAYMENT'
														? 'payments'
														: 'swap_horiz'}
									size={16}
								/>
							</div>
							<div class="min-w-0">
								<div class="truncate font-medium text-[#F2F0EA]">
									{transactionRecord.description}
								</div>
								<div class="text-[11px] text-[#5E5B66]">
									{formatDate(transactionRecord.transactionDate.toISOString())}
								</div>
							</div>
						</div>

						<div
							class="flex-none text-right font-semibold {transactionRecord.type === 'INCOME'
								? 'text-emerald-400'
								: transactionRecord.type === 'RECEIVABLE_PAYMENT'
									? 'text-teal-400'
									: transactionRecord.type === 'RECEIVABLE_DISBURSEMENT'
										? 'text-sky-400'
										: transactionRecord.type === 'TRANSFER'
											? 'text-[#DFC18A]'
											: 'text-red-400'}"
						>
							<span class="money">
								{transactionRecord.type === 'INCOME' ||
								transactionRecord.type === 'RECEIVABLE_PAYMENT'
									? '+'
									: transactionRecord.type === 'TRANSFER'
										? ''
										: '−'}{formatRupiah(transactionRecord.amount)}
							</span>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</Card>
</div>
