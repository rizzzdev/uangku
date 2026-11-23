<script lang="ts">
  import { page } from '$app/state';
  import { Button, Icon } from '../atoms';
  import type { NavigationMenuItem } from '../molecules';

  interface NavbarProperties {
    username?: string;
    fullName?: string;
    privacyMode: boolean;
    isDarkMode: boolean;
    ontoggleprivacy: () => void;
    ontoggletheme: () => void;
    onopenquickadd: () => void;
  }

  let {
    username = 'demo',
    fullName = 'Demo User',
    privacyMode = $bindable(false),
    isDarkMode = $bindable(true),
    ontoggleprivacy,
    ontoggletheme,
    onopenquickadd
  }: NavbarProperties = $props();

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

  let isMobileDrawerOpen = $state(false);

  const currentPath = $derived(page.url.pathname);

  const navigationMenuItems: NavigationMenuItem[] = [
    { href: '/dashboard', label: 'Dashboard', icon: 'space_dashboard' },
    { href: '/transactions', label: 'Transaksi', icon: 'receipt_long' },
    { href: '/accounts', label: 'Rekening', icon: 'account_balance_wallet' },
    { href: '/budgets', label: 'Budget', icon: 'pie_chart' },
    { href: '/categories', label: 'Kategori', icon: 'category' },
    { href: '/debts', label: 'Utang', icon: 'account_balance' },
    { href: '/reports', label: 'Rekap & Laporan', icon: 'summarize' }
  ];

  function closeMobileDrawer(): void {
    isMobileDrawerOpen = false;
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && isMobileDrawerOpen) {
      closeMobileDrawer();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Sticky Topbar Header (Full Width matching voter pattern) -->
<header class="sticky top-0 z-30 w-full border-b border-white/[0.08] bg-[#101014]/95 backdrop-blur-md transition-colors">
  <div class="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
    <!-- Brand Title & Logo -->
    <div class="flex items-center gap-3">
      <a href="/dashboard" class="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
        <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] text-[#14110A] flex items-center justify-center font-display font-bold text-xl shadow-xs shrink-0">
          ₹
        </div>
        <div class="flex flex-col items-start justify-center">
          <span class="font-display font-semibold text-lg tracking-tight text-[#F2F0EA] leading-none">UangKu</span>
          <span class="text-[9.5px] uppercase tracking-widest text-[#8E8B96] leading-tight mt-0.5">Wealth Management</span>
        </div>
      </a>
    </div>

    <!-- Desktop Right Controls -->
    <div class="hidden md:flex items-center gap-2.5">
      <!-- Privacy Toggle -->
      <button
        type="button"
        onclick={ontoggleprivacy}
        class="h-9 px-2.5 rounded-xl border border-white/10 bg-[#17171C] text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5 flex items-center gap-1.5 transition-colors cursor-pointer text-xs"
        title="Mode Privasi (Tekan P)"
      >
        <Icon name={privacyMode ? 'visibility_off' : 'visibility'} size={18} />
        <span class="text-[11px] font-medium">{privacyMode ? 'Privasi Aktif' : 'Privasi'}</span>
      </button>

      <!-- Theme Toggle -->
      <button
        type="button"
        onclick={ontoggletheme}
        class="w-9 h-9 rounded-xl border border-white/10 bg-[#17171C] text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer"
        title="Ganti Tema"
      >
        <Icon name={isDarkMode ? 'light_mode' : 'dark_mode'} size={18} />
      </button>

      <!-- Quick Add Transaction Primary Button -->
      <Button
        variant="primary"
        onclick={onopenquickadd}
        className="gap-1.5 font-semibold text-xs py-2 px-3 shadow-xs"
      >
        <Icon name="add" size={16} />
        <span>Tambah Transaksi</span>
      </Button>
    </div>

    <!-- Mobile Right Controls (with Hamburger Button) -->
    <div class="flex md:hidden items-center gap-2">
      <!-- Privacy Toggle Icon -->
      <button
        type="button"
        onclick={ontoggleprivacy}
        class="w-9 h-9 rounded-xl border border-white/10 bg-[#17171C] text-[#8E8B96] hover:text-[#F2F0EA] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        title="Mode Privasi (P)"
      >
        <Icon name={privacyMode ? 'visibility_off' : 'visibility'} size={18} />
      </button>

      <!-- Theme Toggle Icon -->
      <button
        type="button"
        onclick={ontoggletheme}
        class="w-9 h-9 rounded-xl border border-white/10 bg-[#17171C] text-[#8E8B96] hover:text-[#F2F0EA] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        title="Ganti Tema"
      >
        <Icon name={isDarkMode ? 'light_mode' : 'dark_mode'} size={18} />
      </button>

      <!-- Quick Add Icon Button -->
      <button
        type="button"
        onclick={onopenquickadd}
        class="w-9 h-9 rounded-xl bg-[#C9A96A] text-[#14110A] hover:bg-[#DFC18A] flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-xs font-bold"
        title="Tambah Transaksi"
      >
        <Icon name="add" size={18} />
      </button>

      <!-- Hamburger Button (modeled strictly after voter) -->
      <button
        type="button"
        onclick={() => (isMobileDrawerOpen = !isMobileDrawerOpen)}
        class="w-9 h-9 rounded-xl border border-white/10 bg-[#17171C] text-[#F2F0EA] hover:bg-white/5 flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-xs"
        aria-label="Buka Menu Mobile"
        aria-expanded={isMobileDrawerOpen}
      >
        <Icon name={isMobileDrawerOpen ? 'close' : 'menu'} size={20} />
      </button>
    </div>
  </div>
</header>

<!-- Mobile Full Sidebar Drawer (Sliding in from the left matching voter pattern) -->
{#if isMobileDrawerOpen}
  <!-- Dimmed Backdrop Overlay -->
  <div
    class="md:hidden fixed inset-0 bg-black/75 backdrop-blur-xs z-50 transition-opacity animate-in fade-in duration-200"
    onclick={closeMobileDrawer}
    role="button"
    tabindex="0"
    onkeydown={(event) => event.key === 'Enter' && closeMobileDrawer()}
    aria-label="Tutup menu navigasi"
  ></div>

  <!-- Mobile Sidebar Drawer -->
  <aside
    class="md:hidden fixed top-0 left-0 bottom-0 w-full sm:w-80 max-h-[100dvh] bg-[#101014] border-r border-white/10 z-50 shadow-2xl flex flex-col justify-between p-4 animate-in slide-in-from-left duration-200 overflow-hidden"
  >
    <!-- Drawer Header with Logo and Close Button (shrink-0) -->
    <div class="flex items-center justify-between pb-3 mb-1 border-b border-white/10 shrink-0">
      <div class="flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] text-[#14110A] flex items-center justify-center font-display font-bold text-lg shadow-xs shrink-0">
          ₹
        </div>
        <div class="flex flex-col items-start justify-center">
          <span class="font-display font-semibold text-base text-[#F2F0EA] leading-none">UangKu</span>
          <span class="text-[9px] uppercase tracking-widest text-[#8E8B96] leading-tight mt-0.5">Wealth Management</span>
        </div>
      </div>

      <button
        type="button"
        onclick={closeMobileDrawer}
        class="w-8 h-8 rounded-xl text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        aria-label="Tutup menu"
      >
        <Icon name="close" size={20} />
      </button>
    </div>

    <!-- Scrollable Navigation Section -->
    <div class="flex flex-col gap-1.5 flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 py-1">
      <div class="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#5E5B66] shrink-0">
        Menu Navigasi
      </div>

      {#each navigationMenuItems as item (item.href)}
        {@const isActive =
          currentPath === item.href ||
          (item.href !== '/dashboard' && currentPath.startsWith(item.href))}
        <a
          href={item.href}
          onclick={closeMobileDrawer}
          class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 {isActive
            ? 'bg-[#C9A96A]/15 text-[#DFC18A] font-semibold border-l-2 border-[#C9A96A]'
            : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
        >
          <Icon
            name={item.icon}
            size={20}
            className={isActive ? 'text-[#C9A96A]' : 'text-[#8E8B96]'}
          />
          <span>{item.label}</span>
        </a>
      {/each}
    </div>

    <!-- Bottom Section: Quick Add, User Card & Clear Logout Button -->
    <div class="space-y-2.5 pt-3 mt-auto border-t border-white/10 shrink-0">
      <Button
        variant="primary"
        onclick={() => { closeMobileDrawer(); onopenquickadd(); }}
        className="w-full justify-center py-2.5 text-xs font-semibold gap-1.5"
      >
        <Icon name="add" size={16} />
        <span>Tambah Transaksi</span>
      </Button>

      <div class="p-3 rounded-2xl bg-[#17171C] border border-white/10 flex items-center gap-2.5 shadow-xs">
        <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] text-[#14110A] flex items-center justify-center font-bold text-xs shrink-0 select-none">
          {getInitials(fullName || username)}
        </div>
        <div class="flex flex-col min-w-0 flex-1">
          <span class="text-xs font-bold text-[#F2F0EA] truncate leading-tight">{fullName || username}</span>
          <span class="text-[10px] text-[#8E8B96] truncate mt-0.5">{username}</span>
        </div>
      </div>

      <!-- Logout Button -->
      <form method="POST" action="/auth/logout" class="w-full">
        <button
          type="submit"
          class="w-full flex items-center justify-center gap-2 font-semibold text-xs text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl py-2 transition-colors cursor-pointer"
        >
          <Icon name="logout" size={16} />
          <span>Keluar Akun</span>
        </button>
      </form>
    </div>
  </aside>
{/if}
