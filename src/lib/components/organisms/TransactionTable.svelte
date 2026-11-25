<script lang="ts">
	import { enhance } from '$app/forms';
	import { Badge, Button, Icon, ShimmerSkeleton } from '../atoms';
	import { EmptyStateAlert, ErrorBanner } from '../molecules';
	import { toast } from '#lib/stores/toast';
	import type { TransactionItemView } from './organisms.types';

	interface TransactionTableProperties {
		transactions: TransactionItemView[];
		isLoading?: boolean;
		errorMessage?: string;
		onretry?: () => void;
		onopenadd?: () => void;
		onedit?: (transaction: TransactionItemView) => void;
		onviewreceipt?: (receiptUrl: string, description: string) => void;
		ondelete?: (transactionId: string) => void;
	}

	const {
		transactions,
		isLoading = false,
		errorMessage = '',
		onretry,
		onopenadd,
		onedit,
		onviewreceipt,
		ondelete
	}: TransactionTableProperties = $props();

	function formatRupiah(numericAmount: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}).format(numericAmount);
	}

	function formatDateStandard(isoDateString: string): string {
		const parsedDate = new Date(isoDateString);
		return parsedDate.toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	}

	function hasReceipt(receiptPath?: string | null): boolean {
		return Boolean(
			receiptPath &&
			typeof receiptPath === 'string' &&
			receiptPath.trim().length > 0 &&
			receiptPath.trim() !== 'null' &&
			receiptPath.trim() !== 'undefined'
		);
	}

	const typeConfigMap = {
		INCOME: {
			label: 'Pemasukan',
			badge: 'income' as const,
			sign: '+',
			colorClass: 'text-emerald-400'
		},
		EXPENSE: {
			label: 'Pengeluaran',
			badge: 'expense' as const,
			sign: '−',
			colorClass: 'text-red-400'
		},
		TRANSFER: {
			label: 'Transfer',
			badge: 'transfer' as const,
			sign: '',
			colorClass: 'text-[#DFC18A]'
		},
		DEBT_PAYMENT: {
			label: 'Cicilan Utang',
			badge: 'debt_payment' as const,
			sign: '−',
			colorClass: 'text-amber-400'
		},
		RECEIVABLE_DISBURSEMENT: {
			label: 'Beri Piutang',
			badge: 'receivable_disbursement' as const,
			sign: '−',
			colorClass: 'text-sky-400'
		},
		RECEIVABLE_PAYMENT: {
			label: 'Terima Piutang',
			badge: 'receivable_payment' as const,
			sign: '+',
			colorClass: 'text-teal-400'
		}
	};

	function getTransactionIconName(type: TransactionItemView['type']): string {
		switch (type) {
			case 'INCOME':
				return 'arrow_downward';
			case 'EXPENSE':
				return 'arrow_upward';
			case 'DEBT_PAYMENT':
				return 'payments';
			case 'RECEIVABLE_DISBURSEMENT':
				return 'call_made';
			case 'RECEIVABLE_PAYMENT':
				return 'call_received';
			default:
				return 'swap_horiz';
		}
	}
</script>

<div class="w-full">
	<!-- 1. ERROR STATE -->
	{#if errorMessage}
		<div class="py-4">
			<ErrorBanner {errorMessage} {onretry} />
		</div>

		<!-- 2. LOADING STATE -->
	{:else if isLoading}
		<div class="space-y-3 p-4">
			{#each [1, 2, 3, 4, 5] as skeletonIndex (skeletonIndex)}
				<div
					class="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] p-3"
				>
					<div class="flex items-center gap-3">
						<ShimmerSkeleton height="h-10" width="w-10" rounded="rounded-xl" />
						<div class="space-y-1.5">
							<ShimmerSkeleton height="h-4" width="w-32" />
							<ShimmerSkeleton height="h-3" width="w-20" />
						</div>
					</div>
					<ShimmerSkeleton height="h-5" width="w-24" />
				</div>
			{/each}
		</div>

		<!-- 3. EMPTY STATE -->
	{:else if transactions.length === 0}
		<div class="py-8">
			<EmptyStateAlert
				title="Belum Ada Transaksi"
				description="Belum ada riwayat transaksi yang tercatat untuk periode atau kriteria filter yang Anda pilih."
				icon="receipt_long"
			>
				{#snippet actionSnippet()}
					{#if onopenadd}
						<Button variant="primary" onclick={onopenadd} className="text-xs">
							<Icon name="add" size={16} />
							<span>Catat Transaksi Pertama</span>
						</Button>
					{/if}
				{/snippet}
			</EmptyStateAlert>
		</div>

		<!-- 4. POPULATED STATE -->
	{:else}
		<!-- Desktop View (>= 768px): Tabular Grid -->
		<div class="hidden overflow-x-auto md:block">
			<table class="w-full border-collapse text-left text-sm">
				<thead>
					<tr
						class="border-b border-white/[0.07] text-xs font-semibold tracking-wider text-[#5E5B66] uppercase"
					>
						<th class="px-4 py-3">Transaksi</th>
						<th class="px-4 py-3">Kategori</th>
						<th class="px-4 py-3">Rekening</th>
						<th class="px-4 py-3">Tanggal</th>
						<th class="px-4 py-3 text-right">Nominal</th>
						<th class="px-4 py-3 text-center">Aksi</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-white/[0.04]">
					{#each transactions as transactionItem (transactionItem.id)}
						{@const config = typeConfigMap[transactionItem.type]}
						<tr class="group transition-colors hover:bg-white/[0.02]">
							<td class="px-4 py-3.5">
								<div class="flex items-center gap-3">
									<div
										class="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-white/5 text-[#8E8B96]"
									>
										<Icon name={getTransactionIconName(transactionItem.type)} size={18} />
									</div>
									<div class="min-w-0">
										<div class="max-w-xs truncate font-medium text-[#F2F0EA]">
											{transactionItem.description}
										</div>
										<div class="mt-0.5 flex items-center gap-1.5">
											<Badge variant={config.badge} text={config.label} />
											{#if hasReceipt(transactionItem.receiptPath)}
												<button
													type="button"
													onclick={() =>
														onviewreceipt?.(
															transactionItem.receiptPath!,
															transactionItem.description
														)}
													class="inline-flex cursor-pointer items-center gap-1 rounded bg-[#C9A96A]/10 px-1.5 py-0.5 text-[11px] text-[#C9A96A] transition-colors hover:bg-[#C9A96A]/20"
													title="Klik untuk melihat bukti foto"
												>
													<Icon name="image" size={12} />
													<span>Struk</span>
												</button>
											{/if}
										</div>
									</div>
								</div>
							</td>
							<td class="px-4 py-3.5 text-[#8E8B96]">
								{transactionItem.categoryName || '—'}
							</td>
							<td class="px-4 py-3.5 text-[#8E8B96]">
								{transactionItem.accountName}
							</td>
							<td class="px-4 py-3.5 text-xs text-[#8E8B96]">
								{formatDateStandard(transactionItem.transactionDate)}
							</td>
							<td class="px-4 py-3.5 text-right font-semibold {config.colorClass}">
								<span class="money">{config.sign}{formatRupiah(transactionItem.amount)}</span>
							</td>
							<td class="px-4 py-3 text-center">
								<div class="flex flex-col items-center justify-center gap-1">
									{#if hasReceipt(transactionItem.receiptPath)}
										<button
											type="button"
											onclick={() =>
												onviewreceipt?.(transactionItem.receiptPath!, transactionItem.description)}
											class="cursor-pointer rounded-lg p-1.5 text-[#DFC18A] transition-colors hover:bg-[#DFC18A]/15 hover:text-[#F2F0EA]"
											title="Lihat Bukti Foto"
											aria-label="Lihat Bukti Foto"
										>
											<Icon name="visibility" size={17} />
										</button>
									{:else if !onedit && !ondelete}
										<span
											class="inline-flex cursor-not-allowed items-center justify-center rounded-lg p-1.5 text-[#5E5B66]/60 select-none"
											title="Tidak ada bukti struk"
										>
											<Icon name="visibility_off" size={17} />
										</span>
									{/if}

									{#if onedit}
										<button
											type="button"
											onclick={() => onedit(transactionItem)}
											class="cursor-pointer rounded-lg p-1.5 text-[#8E8B96] transition-colors hover:bg-white/10 hover:text-[#F2F0EA]"
											title="Edit Transaksi"
											aria-label="Edit Transaksi"
										>
											<Icon name="edit" size={17} />
										</button>
									{/if}

									{#if ondelete}
										<form
											method="POST"
											action="?/delete"
											class="inline"
											use:enhance={() => {
												return async ({ result, update }) => {
													await update();
													if (result.type === 'success') {
														toast.success('Transaksi berhasil dihapus.', 'Transaksi Dihapus');
													} else if (result.type === 'failure') {
														const failureData = result.data as
															{ errorMessage?: string } | undefined;
														toast.error(
															failureData?.errorMessage || 'Gagal menghapus transaksi.',
															'Penghapusan Gagal'
														);
													}
												};
											}}
										>
											<input type="hidden" name="transactionId" value={transactionItem.id} />
											<button
												type="submit"
												class="cursor-pointer rounded-lg p-1.5 text-[#5E5B66] transition-colors hover:bg-red-500/10 hover:text-red-400"
												title="Hapus Transaksi"
												aria-label="Hapus Transaksi"
												onclick={(clickEvent) => {
													if (
														!confirm(
															'Apakah Anda yakin ingin menghapus transaksi ini? Saldo rekening akan disesuaikan kembali.'
														)
													) {
														clickEvent.preventDefault();
													}
												}}
											>
												<Icon name="delete_outline" size={17} />
											</button>
										</form>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<!-- Mobile View (< 768px): Card List View -->
		<div class="space-y-2.5 md:hidden">
			{#each transactions as transactionItem (transactionItem.id)}
				{@const config = typeConfigMap[transactionItem.type]}
				<div
					class="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#15151A] p-3.5"
				>
					<div class="flex min-w-0 items-center gap-3">
						<div
							class="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white/5 text-[#8E8B96]"
						>
							<Icon name={getTransactionIconName(transactionItem.type)} size={20} />
						</div>
						<div class="min-w-0">
							<div class="truncate text-sm font-medium text-[#F2F0EA]">
								{transactionItem.description}
							</div>
							<div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#8E8B96]">
								<span>{transactionItem.categoryName || transactionItem.accountName}</span>
								<span>•</span>
								<span>{formatDateStandard(transactionItem.transactionDate)}</span>
							</div>
						</div>
					</div>
					<div class="flex flex-none items-center gap-3 text-right">
						<div>
							<div class="text-sm font-semibold {config.colorClass}">
								<span class="money">{config.sign}{formatRupiah(transactionItem.amount)}</span>
							</div>
							<div class="mt-1 flex justify-end">
								<Badge variant={config.badge} text={config.label} />
							</div>
						</div>

						<div
							class="flex flex-col items-center justify-center gap-1 border-l border-white/[0.08] pl-2.5"
						>
							{#if hasReceipt(transactionItem.receiptPath)}
								<button
									type="button"
									onclick={() =>
										onviewreceipt?.(transactionItem.receiptPath!, transactionItem.description)}
									class="cursor-pointer rounded-lg p-1.5 text-[#DFC18A] transition-colors hover:bg-[#DFC18A]/15 hover:text-[#F2F0EA]"
									title="Lihat Bukti Foto"
									aria-label="Lihat Bukti Foto"
								>
									<Icon name="visibility" size={16} />
								</button>
							{:else if !onedit && !ondelete}
								<span
									class="inline-flex cursor-not-allowed items-center justify-center rounded-lg p-1.5 text-[#5E5B66]/60 select-none"
									title="Tidak ada bukti struk"
								>
									<Icon name="visibility_off" size={16} />
								</span>
							{/if}

							{#if onedit}
								<button
									type="button"
									onclick={() => onedit(transactionItem)}
									class="cursor-pointer rounded-lg p-1.5 text-[#8E8B96] transition-colors hover:bg-white/10 hover:text-[#F2F0EA]"
									title="Edit Transaksi"
									aria-label="Edit Transaksi"
								>
									<Icon name="edit" size={16} />
								</button>
							{/if}

							{#if ondelete}
								<form
									method="POST"
									action="?/delete"
									class="inline"
									use:enhance={() => {
										return async ({ result, update }) => {
											await update();
											if (result.type === 'success') {
												toast.success('Transaksi berhasil dihapus.', 'Transaksi Dihapus');
											} else if (result.type === 'failure') {
												const failureData = result.data as { errorMessage?: string } | undefined;
												toast.error(
													failureData?.errorMessage || 'Gagal menghapus transaksi.',
													'Penghapusan Gagal'
												);
											}
										};
									}}
								>
									<input type="hidden" name="transactionId" value={transactionItem.id} />
									<button
										type="submit"
										class="cursor-pointer rounded-lg p-1.5 text-[#5E5B66] transition-colors hover:bg-red-500/10 hover:text-red-400"
										title="Hapus Transaksi"
										aria-label="Hapus Transaksi"
										onclick={(clickEvent) => {
											if (
												!confirm(
													'Apakah Anda yakin ingin menghapus transaksi ini? Saldo rekening akan disesuaikan kembali.'
												)
											) {
												clickEvent.preventDefault();
											}
										}}
									>
										<Icon name="delete_outline" size={16} />
									</button>
								</form>
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
