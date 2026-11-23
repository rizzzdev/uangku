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
    !!fullNameError ||
    !!usernameError ||
    !!emailError ||
    !!passwordError ||
    !!confirmPasswordError
  );
</script>

<div class="w-full max-w-md mx-auto relative z-10 py-6">
  <!-- Glowing ambient light -->
  <div class="absolute -top-20 -right-20 w-72 h-72 bg-[#C9A96A]/10 rounded-full blur-3xl pointer-events-none"></div>
  <div class="absolute -bottom-20 -left-20 w-72 h-72 bg-[#C9A96A]/5 rounded-full blur-3xl pointer-events-none"></div>

  <Card className="p-8 sm:p-10 border-white/10 bg-[#15151A]/95 shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-xl relative">
    <!-- Brand Header -->
    <div class="flex items-center gap-3.5 mb-2">
      <div class="w-11 h-11 rounded-2xl bg-[#C9A96A] text-[#14110A] flex items-center justify-center font-display font-semibold text-2xl shadow-lg shadow-[#C9A96A]/20">
        ₹
      </div>
      <div>
        <h1 class="text-2xl font-semibold font-display tracking-tight text-[#F2F0EA]">UangKu</h1>
        <span class="text-[10px] uppercase tracking-widest text-[#5E5B66]">Wealth Management</span>
      </div>
    </div>

    <p class="text-xs text-[#8E8B96] mb-6 leading-relaxed">
      Daftar akun baru dan mulai bangun kebiasaan finansial yang sehat hari ini.
    </p>

    <!-- Server Error Alert -->
    {#if form?.errorMessage}
      <div class="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-150">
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

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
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
    <div class="mt-6 pt-5 border-t border-white/[0.08] text-center text-xs text-[#8E8B96]">
      Sudah memiliki akun?
      <a href="/auth/login" class="text-[#DFC18A] hover:underline font-semibold ml-1 inline-flex items-center gap-1">
        <Icon name="arrow_back" size={14} />
        <span>Masuk di sini</span>
      </a>
    </div>

    <p class="mt-6 text-center text-[11px] text-[#5E5B66]">
      UangKu Wealth Management • Mode SSR Aktif
    </p>
  </Card>
</div>
