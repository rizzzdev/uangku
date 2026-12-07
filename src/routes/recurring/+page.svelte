<script lang="ts">
	import { enhance } from '$app/forms';
	import { Badge, Button, Card, CurrencyInput, Icon, Input, Select } from '#lib/components/atoms';
	import { EmptyStateAlert, FormField, ModalDialog } from '#lib/components/molecules';
	import { toast } from '#lib/stores/toast';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	let isCreateOpen = $state(false);
	let description = $state('');
	let type = $state<'EXPENSE' | 'INCOME'>('EXPENSE');
	let amount = $state('');
	let accountId = $state('');
	let categoryId = $state('');
	let frequency = $state<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>('MONTHLY');
	let nextRunDate = $state(new Date().toISOString().slice(0, 10));
	let autoCreate = $state(true);
	let isSubscription = $state(true);

	$effect(() => {
		if (!accountId && data.accounts.length > 0) accountId = data.accounts[0].id;
		if (form?.successMessage) toast.success(form.successMessage);
		if (form?.errorMessage) toast.error(form.errorMessage);
	});

	function formatRupiah(val: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}).format(val);
	}

	const accountOptions = $derived(data.accounts.map((acc) => ({ value: acc.id, label: acc.name })));
	const categoryOptions = $derived([
		{ value: '', label: 'Tanpa Kategori' },
		...data.categories
			.filter((cat) => cat.flowType === type)
			.map((cat) => ({ value: cat.id, label: cat.name }))
	]);
</script>

<div class="space-y-6">
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-3 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Transaksi Berulang & Langganan
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Otomatiskan gaji, kost, tagihan rutin, dan pantau total beban langganan digital Anda.
			</p>
		</div>
		<Button variant="primary" onclick={() => (isCreateOpen = true)} className="text-xs gap-1.5">
			<Icon name="add" size={16} />
			<span>Tambah Jadwal Rutin</span>
		</Button>
	</div>

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
		<Card className="p-4">
			<p class="text-[11px] uppercase tracking-wider text-[#8E8B96]">Beban Langganan / Bulan</p>
			<p class="money mt-1 font-display text-xl font-bold text-[#DFC18A]">
				{formatRupiah(data.summary.monthlyEquivalentTotal)}
			</p>
		</Card>
		<Card className="p-4">
			<p class="text-[11px] uppercase tracking-wider text-[#8E8B96]">Estimasi Langganan / Tahun</p>
			<p class="money mt-1 font-display text-xl font-bold text-[#F2F0EA]">
				{formatRupiah(data.summary.yearlyEquivalentTotal)}
			</p>
		</Card>
		<Card className="p-4">
			<p class="text-[11px] uppercase tracking-wider text-[#8E8B96]">Jatuh Tempo 7 Hari ke Depan</p>
			<p class="mt-1 font-display text-xl font-bold text-emerald-400">
				{data.summary.upcomingSevenDays.length} Tagihan
			</p>
		</Card>
	</div>

	{#if data.recurringItems.length === 0}
		<EmptyStateAlert
			icon="event_repeat"
			title="Belum ada transaksi berulang"
			description="Tambahkan jadwal gaji bulanan, biaya kost, atau langganan digital agar pencatatan berjalan otomatis."
		>
			{#snippet actionSnippet()}
				<Button variant="primary" onclick={() => (isCreateOpen = true)} className="text-xs">
					Buat Jadwal Pertama
				</Button>
			{/snippet}
		</EmptyStateAlert>
	{:else}
		<div class="space-y-3">
			{#each data.recurringItems as item (item.id)}
				<Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
					<div class="space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<span class="font-semibold text-sm text-[#F2F0EA]">{item.description}</span>
							<Badge variant={item.type === 'INCOME' ? 'income' : 'expense'} text={item.frequency} />
							{#if item.isSubscription}
								<Badge variant="gold" text="Langganan" />
							{/if}
							{#if !item.isActive}
								<Badge variant="gray" text="Dijeda" />
							{/if}
						</div>
						<p class="text-xs text-[#8E8B96]">
							{item.account?.name} &bull; Berikutnya: {new Date(item.nextRunDate).toISOString().slice(0, 10)}
							&bull; {item.autoCreate ? 'Catat Otomatis' : 'Pengingat Saja'}
						</p>
					</div>

					<div class="flex items-center gap-3">
						<span class="money font-display text-base font-bold text-[#F2F0EA]">
							{formatRupiah(item.amount)}
						</span>
						<form method="POST" action="?/toggleActive" use:enhance>
							<input type="hidden" name="id" value={item.id} />
							<input type="hidden" name="nextActive" value={String(!item.isActive)} />
							<Button type="submit" variant="secondary" className="text-xs px-3 py-1.5">
								{item.isActive ? 'Jeda' : 'Aktifkan'}
							</Button>
						</form>
						<form method="POST" action="?/delete" use:enhance>
							<input type="hidden" name="id" value={item.id} />
							<button
								type="submit"
								class="cursor-pointer rounded-lg p-1.5 text-[#8E8B96] hover:bg-red-500/10 hover:text-red-400"
								title="Hapus"
							>
								<Icon name="delete" size={16} />
							</button>
						</form>
					</div>
				</Card>
			{/each}
		</div>
	{/if}
</div>

<ModalDialog isOpen={isCreateOpen} title="Tambah Transaksi Berulang" onclose={() => (isCreateOpen = false)}>
	<form
		method="POST"
		action="?/create"
		use:enhance={() => {
			return async ({ update }) => {
				await update();
				isCreateOpen = false;
			};
		}}
		class="space-y-4"
	>
		<FormField label="Deskripsi / Nama Tagihan" htmlFor="rec-desc">
			<Input id="rec-desc" name="description" bind:value={description} placeholder="Mis. Kost Bulanan / Spotify" required />
		</FormField>
		<div class="grid grid-cols-2 gap-3">
			<FormField label="Tipe" htmlFor="rec-type">
				<Select
					id="rec-type"
					name="type"
					bind:value={type}
					options={[
						{ value: 'EXPENSE', label: 'Pengeluaran' },
						{ value: 'INCOME', label: 'Pemasukan' }
					]}
				/>
			</FormField>
			<FormField label="Frekuensi" htmlFor="rec-freq">
				<Select
					id="rec-freq"
					name="frequency"
					bind:value={frequency}
					options={[
						{ value: 'DAILY', label: 'Harian' },
						{ value: 'WEEKLY', label: 'Mingguan' },
						{ value: 'MONTHLY', label: 'Bulanan' },
						{ value: 'YEARLY', label: 'Tahunan' }
					]}
				/>
			</FormField>
		</div>
		<div class="grid grid-cols-2 gap-3">
			<FormField label="Nominal" htmlFor="rec-amount">
				<CurrencyInput id="rec-amount" name="amount" bind:value={amount} required />
			</FormField>
			<FormField label="Tanggal Eksekusi Berikutnya" htmlFor="rec-next">
				<Input id="rec-next" name="nextRunDate" type="date" bind:value={nextRunDate} required />
			</FormField>
		</div>
		<div class="grid grid-cols-2 gap-3">
			<FormField label="Rekening" htmlFor="rec-acc">
				<Select id="rec-acc" name="accountId" bind:value={accountId} options={accountOptions} />
			</FormField>
			<FormField label="Kategori" htmlFor="rec-cat">
				<Select id="rec-cat" name="categoryId" bind:value={categoryId} options={categoryOptions} />
			</FormField>
		</div>
		<div class="flex flex-col gap-2 text-xs text-[#F2F0EA]">
			<label class="flex items-center gap-2">
				<input type="checkbox" name="autoCreate" bind:checked={autoCreate} class="accent-[#C9A96A]" />
				<span>Buat transaksi otomatis saat jatuh tempo</span>
			</label>
			<label class="flex items-center gap-2">
				<input type="checkbox" name="isSubscription" bind:checked={isSubscription} class="accent-[#C9A96A]" />
				<span>Tandai sebagai Langganan / Subscription</span>
			</label>
		</div>
		<div class="flex justify-end gap-2 pt-2">
			<Button type="button" variant="secondary" onclick={() => (isCreateOpen = false)}>Batal</Button>
			<Button type="submit" variant="primary">Simpan Jadwal</Button>
		</div>
	</form>
</ModalDialog>
