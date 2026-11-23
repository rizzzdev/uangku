<script lang="ts">
  import './layout.css';
  import { page } from '$app/state';
  import { Navbar, Sidebar, QuickTransactionModal } from '#lib/components/organisms';
  import type { LayoutProps } from './$types';

  let { data, children }: LayoutProps = $props();

  let privacyMode = $state(false);
  let isDarkMode = $state(true);
  let isQuickAddOpen = $state(false);

  $effect(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('uangku_theme') || 'dark';
      isDarkMode = savedTheme === 'dark';
      document.documentElement.dataset.theme = savedTheme;
    }
  });

  function togglePrivacyMode(): void {
    privacyMode = !privacyMode;
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('privacy', privacyMode);
    }
  }

  function toggleThemeMode(): void {
    isDarkMode = !isDarkMode;
    if (typeof document !== 'undefined') {
      const targetTheme = isDarkMode ? 'dark' : 'light';
      document.documentElement.dataset.theme = targetTheme;
      try {
        localStorage.setItem('uangku_theme', targetTheme);
      } catch (storageError) {
        // Fallback for sandboxed environments
      }
    }
  }

  function handleGlobalKeydown(event: KeyboardEvent): void {
    const activeTagName = (document.activeElement?.tagName || '').toLowerCase();
    if (event.key.toLowerCase() === 'p' && !['input', 'textarea', 'select'].includes(activeTagName)) {
      togglePrivacyMode();
    }
  }

  const isAuthRoute = $derived(page.url.pathname.startsWith('/auth/'));
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<svelte:head>
  <title>UangKu — Personal Finance & Wealth Management</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
</svelte:head>

<div class="min-h-screen flex flex-col bg-[#0B0B0D] text-[#F2F0EA] relative selection:bg-[#C9A96A]/30 selection:text-[#DFC18A] transition-colors duration-200">
  {#if isAuthRoute}
    <!-- Auth screen layout (Full centered canvas without sidebars) -->
    <main class="min-h-screen flex items-center justify-center p-4">
      {@render children()}
    </main>
  {:else}
    <!-- Global Full-Width Sticky Topbar matching voter architecture -->
    <Navbar
      username={data.currentUserSession?.user.username || 'demo'}
      fullName={data.currentUserSession?.user.fullName || 'Demo User'}
      bind:privacyMode
      bind:isDarkMode
      ontoggleprivacy={togglePrivacyMode}
      ontoggletheme={toggleThemeMode}
      onopenquickadd={() => (isQuickAddOpen = true)}
    />

    <!-- Main Body: Desktop Sidebar + Full Width Content Container (w-full, strictly NO max-w) -->
    <div class="flex-1 flex flex-col md:flex-row w-full min-h-[calc(100dvh-4rem)]">
      <!-- Desktop Sidebar (Hidden on mobile, sticky under topbar) -->
      <Sidebar
        username={data.currentUserSession?.user.username || 'demo'}
        fullName={data.currentUserSession?.user.fullName || 'Demo User'}
        onopenquickadd={() => (isQuickAddOpen = true)}
      />

      <!-- Content Container with strictly full width (w-full min-w-0 flex-1) -->
      <div class="flex-1 flex flex-col min-w-0 w-full bg-[#0B0B0D]">
        <main class="flex-1 w-full p-4 sm:p-6 lg:p-8">
          {@render children()}
        </main>
      </div>
    </div>

    <!-- Global Quick Add Transaction Modal -->
    <QuickTransactionModal
      isOpen={isQuickAddOpen}
      accountOptions={data.accountOptions}
      categoryOptions={data.categoryOptions}
      debtOptions={data.debtOptions}
      onclose={() => (isQuickAddOpen = false)}
    />
  {/if}
</div>
