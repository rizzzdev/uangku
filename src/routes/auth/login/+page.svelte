<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button, Card, Icon, Input } from '#lib/components/atoms';
	import { FormField, QuickLoginHelper } from '#lib/components/molecules';
	import { toast } from '#lib/stores/toast';
	import { validateFieldValue } from '#lib/utils/validation';
	import { loginCredentialSchema } from '#lib/modules/auth/validator';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let usernameInput = $state('');
	let passwordInput = $state('');
	let isSubmitting = $state(false);

	// Client-side instant validation state
	let usernameError = $state('');
	let passwordError = $state('');

	function validateUsernameRealtime(): void {
		usernameError = validateFieldValue(loginCredentialSchema, 'username', usernameInput);
	}

	function validatePasswordRealtime(): void {
		passwordError = validateFieldValue(loginCredentialSchema, 'password', passwordInput);
	}

	function handleQuickLogin(selectedUsername: string, selectedPassword: string): void {
		usernameInput = selectedUsername;
		passwordInput = selectedPassword;
		usernameError = '';
		passwordError = '';
		const loginFormElement = document.getElementById('main-login-form') as HTMLFormElement;
		if (loginFormElement) {
			loginFormElement.requestSubmit();
		}
	}
</script>

<div class="relative z-10 mx-auto w-full max-w-md">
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
			Kelola alokasi pos anggaran, pantau sisa utang, dan catat transaksi harian dengan tenang.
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
			id="main-login-form"
			method="POST"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ result, update }) => {
					await update();
					isSubmitting = false;
					if (result.type === 'failure') {
						const failureData = result.data as { errorMessage?: string } | undefined;
						toast.error(
							failureData?.errorMessage || 'Login gagal. Periksa username dan kata sandi.',
							'Autentikasi Gagal'
						);
					}
				};
			}}
			class="space-y-4"
		>
			<FormField label="Username" htmlFor="login-username" required={true}>
				<Input
					id="login-username"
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

			<FormField label="Password" htmlFor="login-password" required={true}>
				<Input
					id="login-password"
					name="password"
					type="password"
					placeholder="••••••••"
					bind:value={passwordInput}
					required={true}
					errorMessage={passwordError}
					oninput={validatePasswordRealtime}
					onblur={validatePasswordRealtime}
				/>
			</FormField>

			<Button
				type="submit"
				variant="primary"
				disabled={isSubmitting || !!usernameError || !!passwordError}
				isLoading={isSubmitting}
				loadingText="Memverifikasi..."
				className="w-full py-3 mt-2 text-sm font-semibold justify-center"
			>
				<Icon name="login" size={18} />
				<span>Masuk ke Dashboard</span>
			</Button>
		</form>

		<!-- Register Navigation Link -->
		<div class="mt-6 border-t border-white/[0.08] pt-5 text-center text-xs text-[#8E8B96]">
			Belum memiliki akun?
			<a
				href="/auth/register"
				class="ml-1 inline-flex items-center gap-1 font-semibold text-[#DFC18A] hover:underline"
			>
				<span>Daftar Sekarang</span>
				<Icon name="arrow_forward" size={14} />
			</a>
		</div>

		<!-- Quick Login Helper (Dev Mode Only) -->
		{#if data.showQuickLogin}
			<QuickLoginHelper onselectcredentials={handleQuickLogin} />
		{/if}

		<p class="mt-6 text-center text-[11px] text-[#5E5B66]">
			UangKu Prototype • Mode SSR Aktif & In-Memory Data
		</p>
	</Card>
</div>
