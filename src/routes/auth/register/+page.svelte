<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button, Card, Icon, Input } from '#lib/components/atoms';
	import { FormField } from '#lib/components/molecules';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	let fullNameInput = $state('');
	let usernameInput = $state('');
	let emailInput = $state('');
	let passwordInput = $state('');
	let confirmPasswordInput = $state('');
	let isSubmitting = $state(false);

	// Client-side realtime validation state
	let fullNameError = $state('');
	let usernameError = $state('');
	let emailError = $state('');
	let passwordError = $state('');
	let confirmPasswordError = $state('');

	function validateFullNameRealtime(): void {
		if (!fullNameInput.trim()) {
			fullNameError = 'Nama lengkap tidak boleh kosong.';
		} else if (fullNameInput.trim().length < 2) {
			fullNameError = 'Nama lengkap minimal 2 karakter.';
		} else {
			fullNameError = '';
		}
	}

	function validateUsernameRealtime(): void {
		const trimmed = usernameInput.trim();
		if (!trimmed) {
			usernameError = 'Username tidak boleh kosong.';
		} else if (trimmed.length < 3) {
			usernameError = 'Username minimal 3 karakter.';
		} else if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
			usernameError = 'Username hanya boleh huruf, angka, dan underscore.';
		} else {
			usernameError = '';
		}
	}

	function validateEmailRealtime(): void {
		const trimmed = emailInput.trim();
		if (!trimmed) {
			emailError = 'Email tidak boleh kosong.';
		} else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
			emailError = 'Format email tidak valid.';
		} else {
			emailError = '';
		}
	}

	function validatePasswordRealtime(): void {
		if (!passwordInput) {
			passwordError = 'Password tidak boleh kosong.';
		} else if (passwordInput.length < 6) {
			passwordError = 'Password minimal 6 karakter.';
		} else {
			passwordError = '';
		}

		if (confirmPasswordInput) {
			validateConfirmPasswordRealtime();
		}
	}

	function validateConfirmPasswordRealtime(): void {
		if (!confirmPasswordInput) {
			confirmPasswordError = 'Konfirmasi password tidak boleh kosong.';
		} else if (confirmPasswordInput !== passwordInput) {
			confirmPasswordError = 'Konfirmasi password tidak cocok dengan password.';
		} else {
			confirmPasswordError = '';
		}
	}

	const hasAnyValidationError = $derived(
		!!fullNameError || !!usernameError || !!emailError || !!passwordError || !!confirmPasswordError
	);
</script>

<div class="relative z-10 mx-auto w-full max-w-md py-6">
	<!-- Glowing ambient light -->
	<div
		class="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-[#C9A96A]/10 blur-3xl"
	></div>
	<div
		class="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-[#C9A96A]/5 blur-3xl"
	></div>

	<Card
		className="p-8 sm:p-10 border-white/10 bg-[#15151A]/95 shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-xl relative"
	>
		<!-- Brand Header -->
		<div class="mb-2 flex items-center gap-3.5">
			<div
				class="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C9A96A] font-display text-2xl font-semibold text-[#14110A] shadow-lg shadow-[#C9A96A]/20"
			>
				₹
			</div>
			<div>
				<h1 class="font-display text-2xl font-semibold tracking-tight text-[#F2F0EA]">UangKu</h1>
				<span class="text-[10px] tracking-widest text-[#5E5B66] uppercase">Wealth Management</span>
			</div>
		</div>

		<p class="mb-6 text-xs leading-relaxed text-[#8E8B96]">
			Daftar akun baru dan mulai bangun kebiasaan finansial yang sehat hari ini.
		</p>

		<!-- Server Error Alert -->
		{#if form?.errorMessage}
			<div
				class="animate-in fade-in mb-5 flex items-center gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-xs text-red-300 duration-150"
			>
				<Icon name="error" size={18} className="text-red-400 flex-none" />
				<span>{form.errorMessage}</span>
			</div>
		{/if}

		<!-- Form with SvelteKit Enhance & Double-Submit Protection -->
		<form
			id="register-form"
			method="POST"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ update }) => {
					await update();
					isSubmitting = false;
				};
			}}
			class="space-y-3.5"
		>
			<FormField label="Nama Lengkap" htmlFor="register-fullname" required={true}>
				<Input
					id="register-fullname"
					name="fullName"
					type="text"
					placeholder="mis. Rifki Pratama"
					bind:value={fullNameInput}
					required={true}
					errorMessage={fullNameError}
					oninput={validateFullNameRealtime}
					onblur={validateFullNameRealtime}
				/>
			</FormField>

			<div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
				<FormField label="Username" htmlFor="register-username" required={true}>
					<Input
						id="register-username"
						name="username"
						type="text"
						placeholder="username"
						bind:value={usernameInput}
						required={true}
						errorMessage={usernameError}
						oninput={validateUsernameRealtime}
						onblur={validateUsernameRealtime}
					/>
				</FormField>

				<FormField label="Email" htmlFor="register-email" required={true}>
					<Input
						id="register-email"
						name="email"
						type="email"
						placeholder="nama@email.com"
						bind:value={emailInput}
						required={true}
						errorMessage={emailError}
						oninput={validateEmailRealtime}
						onblur={validateEmailRealtime}
					/>
				</FormField>
			</div>

			<FormField label="Password" htmlFor="register-password" required={true}>
				<Input
					id="register-password"
					name="password"
					type="password"
					placeholder="Minimal 6 karakter"
					bind:value={passwordInput}
					required={true}
					errorMessage={passwordError}
					oninput={validatePasswordRealtime}
					onblur={validatePasswordRealtime}
				/>
			</FormField>

			<FormField label="Konfirmasi Password" htmlFor="register-confirm-password" required={true}>
				<Input
					id="register-confirm-password"
					name="confirmPassword"
					type="password"
					placeholder="Ulangi password"
					bind:value={confirmPasswordInput}
					required={true}
					errorMessage={confirmPasswordError}
					oninput={validateConfirmPasswordRealtime}
					onblur={validateConfirmPasswordRealtime}
				/>
			</FormField>

			<Button
				type="submit"
				variant="primary"
				disabled={isSubmitting || hasAnyValidationError}
				isLoading={isSubmitting}
				loadingText="Mendaftarkan Akun..."
				className="w-full py-3 mt-3 text-sm font-semibold justify-center"
			>
				<Icon name="person_add" size={18} />
				<span>Daftar Akun Baru</span>
			</Button>
		</form>

		<!-- Login Navigation Link -->
		<div class="mt-6 border-t border-white/[0.08] pt-5 text-center text-xs text-[#8E8B96]">
			Sudah memiliki akun?
			<a
				href="/auth/login"
				class="ml-1 inline-flex items-center gap-1 font-semibold text-[#DFC18A] hover:underline"
			>
				<Icon name="arrow_back" size={14} />
				<span>Masuk di sini</span>
			</a>
		</div>

		<p class="mt-6 text-center text-[11px] text-[#5E5B66]">
			UangKu Wealth Management • Mode SSR Aktif
		</p>
	</Card>
</div>
