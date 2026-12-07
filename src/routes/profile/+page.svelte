<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button, Card, Icon, Input, Select } from '#lib/components/atoms';
	import { FormField } from '#lib/components/molecules';
	import { toast } from '#lib/stores/toast';
	import { validateFieldValue } from '#lib/utils/validation';
	import { updateProfileSchema, changePasswordSchema } from '#lib/modules/auth/validator';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	// Profile Form State
	let fullName = $state('');
	let username = $state('');
	let isSubmittingProfile = $state(false);
	let nameError = $state('');
	let usernameError = $state('');

	// Password Form State
	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let isSubmittingPassword = $state(false);
	let showCurrentPassword = $state(false);
	let showNewPassword = $state(false);
	let showConfirmPassword = $state(false);

	let currentPasswordError = $state('');
	let newPasswordError = $state('');
	let confirmPasswordError = $state('');

	$effect(() => {
		fullName = data.profileUser.fullName || '';
		username = data.profileUser.username || '';
	});

	function getInitials(nameInput: string): string {
		const nameWords = nameInput.trim().split(/\s+/).filter(Boolean);
		if (nameWords.length >= 2) {
			return (nameWords[0][0] + nameWords[1][0]).toUpperCase();
		}
		if (nameWords.length === 1) {
			return nameWords[0].slice(0, 2).toUpperCase();
		}
		return 'DU';
	}

	function validateNameRealtime(): void {
		nameError = validateFieldValue(updateProfileSchema, 'fullName', fullName);
	}

	function validateUsernameRealtime(): void {
		usernameError = validateFieldValue(updateProfileSchema, 'username', username);
	}

	function validatePasswordRealtime(): void {
		currentPasswordError = validateFieldValue(
			changePasswordSchema,
			'currentPassword',
			currentPassword
		);
		newPasswordError = validateFieldValue(changePasswordSchema, 'newPassword', newPassword);
		if (!newPasswordError && currentPassword && newPassword === currentPassword) {
			newPasswordError = 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini.';
		}
		confirmPasswordError = validateFieldValue(
			changePasswordSchema,
			'confirmPassword',
			confirmPassword
		);
		if (!confirmPasswordError && newPassword && confirmPassword !== newPassword) {
			confirmPasswordError = 'Konfirmasi kata sandi tidak cocok.';
		}
	}
</script>

<div class="space-y-6">
	<!-- Header -->
	<div class="border-b border-white/[0.07] pb-4">
		<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA] sm:text-3xl">
			Profil Pengguna & Keamanan
		</h1>
		<p class="mt-1 text-xs text-[#8E8B96] sm:text-sm">
			Kelola informasi identitas, kredensial akun, dan pembaharuan kata sandi.
		</p>
	</div>

	<!-- Server Message Alert (If any) -->
	{#if form?.errorMessage}
		<div
			class="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-300"
		>
			<Icon name="error" size={18} className="text-red-400 shrink-0" />
			<span>{form.errorMessage}</span>
		</div>
	{/if}

	<!-- 2-Column Responsive Layout -->
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<!-- Section 1: Profil Identitas -->
		<Card className="p-6 flex flex-col justify-between">
			<div class="space-y-6">
				<!-- Header Card Identitas -->
				<div class="flex items-center gap-4 border-b border-white/[0.07] pb-5">
					<div
						class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] text-lg font-bold text-[#14110A] shadow-lg select-none"
					>
						{getInitials(fullName || username)}
					</div>
					<div class="min-w-0 flex-1">
						<h2 class="truncate font-display text-lg font-semibold text-[#F2F0EA]">
							{fullName || username}
						</h2>
						<p class="truncate font-mono text-xs text-[#DFC18A]">@{username}</p>
						<span
							class="mt-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400"
						>
							<Icon name="verified_user" size={12} />
							<span>Akun Terverifikasi</span>
						</span>
					</div>
				</div>

				<!-- Form Update Profil -->
				<form
					id="update-profile-form"
					method="POST"
					action="?/updateProfile"
					use:enhance={() => {
						isSubmittingProfile = true;
						return async ({ result, update }) => {
							await update();
							isSubmittingProfile = false;
							if (result.type === 'success') {
								toast.success('Profil pengguna berhasil diperbarui.', 'Profil Tersimpan');
							} else if (result.type === 'failure') {
								toast.error(
									(result.data as { errorMessage?: string })?.errorMessage ||
										'Gagal memperbarui profil.',
									'Validasi Gagal'
								);
							}
						};
					}}
					class="space-y-4"
				>
					<FormField label="Nama Lengkap" htmlFor="profile-fullname" required={true}>
						<Input
							id="profile-fullname"
							name="fullName"
							type="text"
							placeholder="mis. Rizqon Maulana"
							bind:value={fullName}
							required={true}
							errorMessage={nameError}
							oninput={validateNameRealtime}
							onblur={validateNameRealtime}
						/>
					</FormField>

					<FormField
						label="Username"
						htmlFor="profile-username"
						required={true}
						helperText="Hanya boleh kombinasi huruf, angka, dan underscore."
					>
						<Input
							id="profile-username"
							name="username"
							type="text"
							placeholder="mis. rizzzdev"
							bind:value={username}
							required={true}
							errorMessage={usernameError}
							oninput={validateUsernameRealtime}
							onblur={validateUsernameRealtime}
						/>
					</FormField>
				</form>
			</div>

			<div class="mt-6 flex justify-end border-t border-white/[0.07] pt-4">
				<Button
					type="submit"
					form="update-profile-form"
					variant="primary"
					disabled={isSubmittingProfile || !!nameError || !!usernameError}
					isLoading={isSubmittingProfile}
					loadingText="Menyimpan..."
				>
					<Icon name="check" size={16} />
					<span>Simpan Perubahan Profil</span>
				</Button>
			</div>
		</Card>

		<!-- Section 2: Keamanan & Ganti Kata Sandi -->
		<Card className="p-6 flex flex-col justify-between">
			<div class="space-y-6">
				<!-- Header Card Keamanan -->
				<div class="flex items-center gap-3 border-b border-white/[0.07] pb-5">
					<div
						class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400"
					>
						<Icon name="lock" size={20} />
					</div>
					<div>
						<h2 class="font-display text-base font-semibold text-[#F2F0EA]">
							Keamanan & Kata Sandi
						</h2>
						<p class="text-xs text-[#8E8B96]">
							Perbarui kata sandi secara berkala untuk menjaga keamanan akun Anda.
						</p>
					</div>
				</div>

				<!-- Form Ganti Password -->
				<form
					id="change-password-form"
					method="POST"
					action="?/changePassword"
					use:enhance={() => {
						isSubmittingPassword = true;
						return async ({ result, update }) => {
							await update();
							isSubmittingPassword = false;
							if (result.type === 'success') {
								toast.success('Kata sandi berhasil diperbarui.', 'Keamanan Akun');
								currentPassword = '';
								newPassword = '';
								confirmPassword = '';
							} else if (result.type === 'failure') {
								toast.error(
									(result.data as { errorMessage?: string })?.errorMessage ||
										'Gagal memperbarui kata sandi.',
									'Validasi Gagal'
								);
							}
						};
					}}
					class="space-y-4"
				>
					<!-- Kata Sandi Saat Ini -->
					<FormField label="Kata Sandi Saat Ini" htmlFor="current-password" required={true}>
						<div class="relative">
							<Input
								id="current-password"
								name="currentPassword"
								type={showCurrentPassword ? 'text' : 'password'}
								placeholder="Masukkan kata sandi saat ini"
								bind:value={currentPassword}
								required={true}
								errorMessage={currentPasswordError}
								oninput={validatePasswordRealtime}
								onblur={validatePasswordRealtime}
								className="pr-10"
							/>
							<button
								type="button"
								onclick={() => (showCurrentPassword = !showCurrentPassword)}
								class="absolute top-3.5 right-3 text-[#8E8B96] transition-colors hover:text-white"
								title={showCurrentPassword ? 'Sembunyikan' : 'Tampilkan'}
							>
								<Icon name={showCurrentPassword ? 'visibility_off' : 'visibility'} size={18} />
							</button>
						</div>
					</FormField>

					<!-- Kata Sandi Baru -->
					<FormField
						label="Kata Sandi Baru"
						htmlFor="new-password"
						required={true}
						helperText="Minimal 8 karakter dan tidak boleh sama dengan kata sandi saat ini."
					>
						<div class="relative">
							<Input
								id="new-password"
								name="newPassword"
								type={showNewPassword ? 'text' : 'password'}
								placeholder="Minimal 8 karakter"
								bind:value={newPassword}
								required={true}
								errorMessage={newPasswordError}
								oninput={validatePasswordRealtime}
								onblur={validatePasswordRealtime}
								className="pr-10"
							/>
							<button
								type="button"
								onclick={() => (showNewPassword = !showNewPassword)}
								class="absolute top-3.5 right-3 text-[#8E8B96] transition-colors hover:text-white"
								title={showNewPassword ? 'Sembunyikan' : 'Tampilkan'}
							>
								<Icon name={showNewPassword ? 'visibility_off' : 'visibility'} size={18} />
							</button>
						</div>
					</FormField>

					<!-- Konfirmasi Kata Sandi Baru -->
					<FormField label="Konfirmasi Kata Sandi Baru" htmlFor="confirm-password" required={true}>
						<div class="relative">
							<Input
								id="confirm-password"
								name="confirmPassword"
								type={showConfirmPassword ? 'text' : 'password'}
								placeholder="Ketik ulang kata sandi baru"
								bind:value={confirmPassword}
								required={true}
								errorMessage={confirmPasswordError}
								oninput={validatePasswordRealtime}
								onblur={validatePasswordRealtime}
								className="pr-10"
							/>
							<button
								type="button"
								onclick={() => (showConfirmPassword = !showConfirmPassword)}
								class="absolute top-3.5 right-3 text-[#8E8B96] transition-colors hover:text-white"
								title={showConfirmPassword ? 'Sembunyikan' : 'Tampilkan'}
							>
								<Icon name={showConfirmPassword ? 'visibility_off' : 'visibility'} size={18} />
							</button>
						</div>
					</FormField>
				</form>
			</div>

			<div class="mt-6 flex justify-end border-t border-white/[0.07] pt-4">
				<Button
					type="submit"
					form="change-password-form"
					variant="secondary"
					disabled={isSubmittingPassword ||
						!currentPassword ||
						!newPassword ||
						!confirmPassword ||
						!!currentPasswordError ||
						!!newPasswordError ||
						!!confirmPasswordError}
					isLoading={isSubmittingPassword}
					loadingText="Memperbarui..."
				>
					<Icon name="key" size={16} />
					<span>Perbarui Kata Sandi</span>
				</Button>
			</div>
		</Card>
	</div>

	<!-- Section 3: Siklus Gajian, Aturan Auto-Kategorisasi & Backup Data -->
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<Card className="p-6 space-y-5">
			<div>
				<h2 class="font-display text-lg font-semibold text-[#F2F0EA]">
					Siklus Gajian &amp; Portabilitas Data
				</h2>
				<p class="mt-1 text-xs text-[#8E8B96]">
					Sesuaikan tanggal mulai siklus anggaran (misal gajian tgl 25) dan unduh salinan data lengkap Anda.
				</p>
			</div>

			<form method="POST" action="?/updateCycleDay" use:enhance class="flex items-end gap-3">
				<div class="flex-1">
					<FormField label="Tanggal Mulai Siklus Anggaran (1–28)" htmlFor="cycle-start-day">
						<Input
							id="cycle-start-day"
							name="budgetCycleStartDay"
							type="number"
							value={String(data.budgetCycleStartDay)}
							className="text-xs"
						/>
					</FormField>
				</div>
				<Button type="submit" variant="primary" className="text-xs py-2.5">Simpan Siklus</Button>
			</form>

			<div class="border-t border-white/10 pt-4 flex items-center justify-between gap-3">
				<div class="text-xs text-[#8E8B96]">
					Unduh seluruh rekening, kategori, budget, transaksi, dan utang/piutang dalam format JSON.
				</div>
				<a
					href="/api/export/backup"
					class="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#C9A96A]/40 bg-[#C9A96A]/10 px-3.5 py-2 text-xs font-semibold text-[#DFC18A] hover:bg-[#C9A96A]/20"
				>
					<Icon name="download" size={16} />
					<span>Backup JSON</span>
				</a>
			</div>
		</Card>

		<Card className="p-6 space-y-4">
			<div>
				<h2 class="font-display text-lg font-semibold text-[#F2F0EA]">
					Aturan Auto-Kategorisasi
				</h2>
				<p class="mt-1 text-xs text-[#8E8B96]">
					Kata kunci pada deskripsi (mis. &ldquo;indomaret&rdquo;, &ldquo;pln&rdquo;) otomatis memilih kategori saat impor CSV atau ketik cepat.
				</p>
			</div>

			<form method="POST" action="?/createRule" use:enhance class="grid grid-cols-1 gap-2 sm:grid-cols-3">
				<Input id="rule-keyword" name="keyword" placeholder="Kata kunci (mis. gojek)" className="text-xs" required />
				<Select
					id="rule-category"
					name="categoryId"
					value={data.categories[0]?.id ?? ''}
					options={data.categories.map((c) => ({ value: c.id, label: c.name }))}
				/>
				<Button type="submit" variant="secondary" className="text-xs">Tambah Aturan</Button>
			</form>

			<div class="max-h-40 space-y-1.5 overflow-y-auto">
				{#each data.rules as rule (rule.id)}
					<div class="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-xs">
						<span>
							<span class="font-mono text-[#DFC18A]">"{rule.keyword}"</span> &rarr; {rule.categoryName}
						</span>
						<form method="POST" action="?/deleteRule" use:enhance>
							<input type="hidden" name="ruleId" value={rule.id} />
							<button type="submit" class="cursor-pointer text-[#8E8B96] hover:text-red-400">
								<Icon name="delete" size={15} />
							</button>
						</form>
					</div>
				{/each}
			</div>
		</Card>
	</div>
</div>
