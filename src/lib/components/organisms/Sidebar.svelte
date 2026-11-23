<script lang="ts">
  import { page } from '$app/state';
  import { Button, Icon } from '../atoms';
  import type { NavigationMenuItem } from '../molecules';

  interface SidebarProperties {
    username?: string;
    fullName?: string;
    onopenquickadd: () => void;
    className?: string;
  }

  const {
    username = 'demo',
    fullName = 'Demo User',
    onopenquickadd,
    className = ''
  }: SidebarProperties = $props();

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
</script>

<aside
  class="w-64 shrink-0 border-r border-white/10 bg-[#101014] h-[calc(100dvh-4rem)] max-h-[calc(100dvh-4rem)] sticky top-16 hidden md:flex flex-col justify-between p-4 overflow-hidden transition-colors {className}"
>
  <!-- Navigation Links Section -->
  <div class="flex flex-col gap-1.5 flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1">
    <div class="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5E5B66] shrink-0">
      Menu Navigasi
    </div>

    {#each navigationMenuItems as item (item.href)}
      {@const isActive =
        currentPath === item.href ||
        (item.href !== '/dashboard' && currentPath.startsWith(item.href))}
      <a
        href={item.href}
        class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 {isActive
          ? 'bg-[#C9A96A]/15 text-[#DFC18A] shadow-xs font-semibold border-l-2 border-[#C9A96A]'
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

  <!-- Bottom Section: Quick Add, User Profile Card & Logout (Matching voter layout) -->
  <div class="space-y-2.5 pt-3 border-t border-white/10 shrink-0">
    <Button
      variant="primary"
      onclick={onopenquickadd}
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

    <!-- Clear Logout Button with Text and Icon -->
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
