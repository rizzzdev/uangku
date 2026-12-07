<script lang="ts">
	import { enhance } from '$app/forms';
	import { Badge, Button, Card, CurrencyInput, Icon, Input, Select } from '#lib/components/atoms';
	import { EmptyStateAlert, FormField, ModalDialog } from '#lib/components/molecules';
	import { toast } from '#lib/stores/toast';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	let isCreateOpen = $state(false);
	let isContributeOpen = $state(false);
	let selectedGoal = $state<(typeof data.goals)[number] | null>(null);

	let goalName = $state('');
	let accountId = $state('');
	let targetAmount = $state('');
	let currentAmount = $state('0');
	let targetDate = $state('');
	let isEmergency = $state(false);
	let contributeAmount = $state('');

	$effect(() => {
		if (!accountId && data.savingsAccounts.length > 0) {
			accountId = data.savingsAccounts[0].id;
		}
		if (form?.successMessage) {
			toast.success(form.successMessage);
		}
		if (form?.errorMessage) {
			toast.error(form.errorMessage);
		}
	});

	function formatRupiah(amount: number): string {
		return new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: 'IDR',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}).format(amount);
	}

	const accountOptions = $derived(
		data.savingsAccounts.map((acc) => ({
			value: acc.id,
			label: `${acc.name} (${formatRupiah(acc.balance)})`
		}))
	);
</script>

<div class="space-y-6">
	<div
		class="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-3 sm:flex-row sm:items-center"
	>
		<div>
			<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
				Target Tabungan & Sinking Funds
			</h1>
			<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
				Pisahkan tujuan tabungan (Dana Darurat, Pajak STNK, DP Rumah, Liburan) dengan proyeksi setoran bulanan.
			</p>
		</div>
		<Button variant="primary" onclick={() => (isCreateOpen = true)} className="text-xs gap-1.5">
			<Icon name="add" size={16} />
			<span>Tambah Target</span>
		</Button>
	</div>

	{#if data.goals.length === 0}
		<EmptyStateAlert
			icon="savings"
			title="Belum ada target tabungan"
			description="Buat kantong tujuan khusus seperti Dana Darurat atau Sinking Fund agar tabungan lebih terarah."
		>
			{#snippet actionSnippet()}
				<Button variant="primary" onclick={() => (isCreateOpen = true)} className="text-xs">
					Buat Target Pertama
				</Button>
			{/snippet}
		</EmptyStateAlert>
	{:else}
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
			{#each data.goals as goal (goal.id)}
				<Card className="p-5 flex flex-col justify-between gap-4">
					<div class="space-y-3">
						<div class="flex items-start justify-between gap-2">
							<div>
								<div class="flex items-center gap-2">
									<h3 class="font-display text-base font-semibold text-[#F2F0EA]">{goal.name}</h3>
									{#if goal.isEmergency}
										<Badge variant="gold" text="Dana Darurat" />
									{/if}
									{#if goal.isCompleted}
										<Badge variant="income" text="Tercapai" />
									{/if}
								</div>
								<p class="mt-0.5 text-xs text-[#8E8B96]">Rekening: {goal.accountName}</p>
							</div>
							<form method="POST" action="?/delete" use:enhance>
								<input type="hidden" name="goalId" value={goal.id} />
								<button
									type="submit"
									class="cursor-pointer rounded-lg p-1.5 text-[#8E8B96] hover:bg-red-500/10 hover:text-red-400"
									title="Hapus target"
								>
									<Icon name="delete" size={16} />
								</button>
							</form>
						</div>

						<div>
							<div class="mb-1.5 flex items-baseline justify-between text-xs">
								<span class="money font-semibold text-[#DFC18A]">
									{formatRupiah(goal.currentAmount)}
								</span>
								<span class="money text-[#8E8B96]">
									dari {formatRupiah(goal.targetAmount)} ({goal.projection.progressPercent}%)
								</span>
							</div>
							<div class="h-2 w-full overflow-hidden rounded-full bg-white/10">
								<div
									class="h-full rounded-full bg-gradient-to-r from-[#C9A96A] to-[#DFC18A] transition-all"
									style="width: {goal.projection.progressPercent}%"
								></div>
							</div>
						</div>

						{#if !goal.isCompleted && goal.projection.recommendedMonthlyContribution}
							<div class="rounded-xl border border-white/10 bg-[#1B1B21] p-2.5 text-[11px] text-[#8E8B96]">
								Target {goal.targetDate} ({goal.projection.monthsRemaining} bln lagi) &bull;
								Setor <span class="money font-semibold text-[#F2F0EA]">{formatRupiah(goal.projection.recommendedMonthlyContribution)}/bln</span>
							</div>
						{/if}
					</div>

					<Button
						variant="secondary"
						onclick={() => {
							selectedGoal = goal;
							contributeAmount = '';
							isContributeOpen = true;
						}}
						className="w-full justify-center text-xs"
					>
						<Icon name="add_circle" size={15} />
						<span>Update Progres Saldo</span>
					</Button>
				</Card>
			{/each}
		</div>
	{/if}
</div>

<ModalDialog
	isOpen={isCreateOpen}
	title="Buat Target Tabungan / Sinking Fund"
	onclose={() => (isCreateOpen = false)}
>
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
		<FormField label="Nama Target" htmlFor="goal-name">
			<Input id="goal-name" name="name" bind:value={goalName} placeholder="Mis. Dana Darurat / Pajak STNK" required />
		</FormField>
		<FormField label="Rekening Penyimpanan" htmlFor="goal-account">
			<Select id="goal-account" name="accountId" bind:value={accountId} options={accountOptions} />
		</FormField>
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			<FormField label="Nominal Target" htmlFor="goal-target">
				<CurrencyInput id="goal-target" name="targetAmount" bind:value={targetAmount} required />
			</FormField>
			<FormField label="Saldo Terkumpul Awal" htmlFor="goal-current">
				<CurrencyInput id="goal-current" name="currentAmount" bind:value={currentAmount} />
			</FormField>
		</div>
		<FormField label="Tanggal Target (Opsional)" htmlFor="goal-date">
			<Input id="goal-date" name="targetDate" type="date" bind:value={targetDate} />
		</FormField>
		<label class="flex items-center gap-2 text-xs text-[#F2F0EA]">
			<input type="checkbox" name="isEmergency" bind:checked={isEmergency} class="accent-[#C9A96A]" />
			<span>Tandai sebagai Kantong Dana Darurat</span>
		</label>
		<div class="flex justify-end gap-2 pt-2">
			<Button type="button" variant="secondary" onclick={() => (isCreateOpen = false)}>Batal</Button>
			<Button type="submit" variant="primary">Simpan Target</Button>
		</div>
	</form>
</ModalDialog>

<ModalDialog
	isOpen={isContributeOpen}
	title={selectedGoal ? `Update Saldo: ${selectedGoal.name}` : 'Update Saldo'}
	onclose={() => (isContributeOpen = false)}
>
	{#if selectedGoal}
		<form
			method="POST"
			action="?/contribute"
			use:enhance={() => {
				return async ({ update }) => {
					await update();
					isContributeOpen = false;
				};
			}}
			class="space-y-4"
		>
			<input type="hidden" name="goalId" value={selectedGoal.id} />
			<FormField label="Nominal Tambahan (Rp)" htmlFor="goal-contrib">
				<CurrencyInput id="goal-contrib" name="amount" bind:value={contributeAmount} required />
			</FormField>
			<div class="flex justify-end gap-2 pt-2">
				<Button type="button" variant="secondary" onclick={() => (isContributeOpen = false)}>Batal</Button>
				<Button type="submit" variant="primary">Simpan</Button>
			</div>
		</form>
	{/if}
</ModalDialog>
