<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Card, Icon, Input } from '#lib/components/atoms';
  import { FormField, QuickLoginHelper } from '#lib/components/molecules';
  import type { ActionData, PageData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let usernameInput = $state('');
  let passwordInput = $state('');
  let isSubmitting = $state(false);

  // Client-side instant validation state
  let usernameError = $state('');
  let passwordError = $state('');

  function validateUsernameRealtime(): void {
    if (!usernameInput.trim()) {
      usernameError = 'Username tidak boleh kosong.';
    } else if (usernameInput.trim().length < 3) {
      usernameError = 'Username minimal 3 karakter.';
    } else {
      usernameError = '';
    }
  }

  function validatePasswordRealtime(): void {
    if (!passwordInput) {
      passwordError = 'Password tidak boleh kosong.';
    } else if (passwordInput.length < 4) {
      passwordError = 'Password minimal 4 karakter.';
    } else {
      passwordError = '';
    }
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

<div class="w-full max-w-md mx-auto relative z-10">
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
      Kelola alokasi pos anggaran, pantau sisa utang, dan catat transaksi harian dengan tenang.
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
      id="main-login-form"
      method="POST"
      use:enhance={() => {
        isSubmitting = true;
        return async ({ update }) => {
          await update();
          isSubmitting = false;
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
    <div class="mt-6 pt-5 border-t border-white/[0.08] text-center text-xs text-[#8E8B96]">
      Belum memiliki akun?
      <a href="/auth/register" class="text-[#DFC18A] hover:underline font-semibold ml-1 inline-flex items-center gap-1">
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
