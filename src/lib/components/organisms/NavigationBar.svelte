<script lang="ts">
  import { Button, Icon } from '../atoms';
  import { HamburgerDrawer, type NavigationMenuItem } from '../molecules';

  interface NavigationBarProperties {
    activeRoutePath: string;
    username?: string;
    privacyMode: boolean;
    isDarkMode: boolean;
    ontoggleprivacy: () => void;
    ontoggletheme: () => void;
    onopenquickadd: () => void;
  }

  let {
    activeRoutePath,
    username = 'demo',
    privacyMode = $bindable(false),
    isDarkMode = $bindable(true),
    ontoggleprivacy,
    ontoggletheme,
    onopenquickadd
  }: NavigationBarProperties = $props();

  let isMobileDrawerOpen = $state(false);

  const navigationMenuItems: NavigationMenuItem[] = [
    { href: '/dashboard', label: 'Dashboard', icon: 'space_dashboard' },
    { href: '/transactions', label: 'Transaksi', icon: 'receipt_long' },
    { href: '/accounts', label: 'Rekening', icon: 'account_balance_wallet' },
    { href: '/budgets', label: 'Budget', icon: 'pie_chart' },
    { href: '/debts', label: 'Utang', icon: 'account_balance' },
    { href: '/reports', label: 'Rekap & Laporan', icon: 'summarize' }
  ];
</script>

<!-- Mobile Topbar (< 768px) -->
<header class="md:hidden flex items-center justify-between px-4 py-3 bg-[#101014] border-b border-white/[0.07] sticky top-0 z-40 backdrop-blur-md">
  <div class="flex items-center gap-2.5">
    <button
      type="button"
      onclick={() => (isMobileDrawerOpen = true)}
      class="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#F2F0EA] hover:bg-white/10 active:scale-95 transition-all"
      aria-label="Buka Menu"
    >
      <Icon name="menu" size={22} />
    </button>
    <a href="/dashboard" class="flex items-center gap-2">
      <div class="w-7 h-7 rounded-lg bg-[#C9A96A] text-[#14110A] flex items-center justify-center font-display font-semibold text-base">
        ₹
      </div>
      <span class="font-display font-semibold text-base tracking-tight text-[#F2F0EA]">UangKu</span>
    </a>
  </div>

  <div class="flex items-center gap-1.5">
    <button
      type="button"
      onclick={ontoggleprivacy}
      class="w-8 h-8 rounded-lg flex items-center justify-center text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5 transition-colors"
      title="Mode Privasi (P)"
    >
      <Icon name={privacyMode ? 'visibility_off' : 'visibility'} size={19} />
    </button>
    <button
      type="button"
      onclick={ontoggletheme}
      class="w-8 h-8 rounded-lg flex items-center justify-center text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5 transition-colors"
      title="Ganti Tema"
    >
      <Icon name={isDarkMode ? 'light_mode' : 'dark_mode'} size={19} />
    </button>
    <Button
      variant="primary"
      onclick={onopenquickadd}
      className="p-2 sm:px-3 text-xs flex items-center gap-1"
      title="Tambah Transaksi"
    >
      <Icon name="add" size={18} />
      <span class="hidden sm:inline">Transaksi</span>
    </Button>
  </div>
</header>

<!-- Desktop Sidebar (>= 768px) -->
<aside class="hidden md:flex fixed inset-y-0 left-0 w-60 bg-[#101014] border-r border-white/[0.07] flex-col justify-between p-5 z-30">
  <div>
    <!-- Brand -->
    <a href="/dashboard" class="flex items-center gap-3 px-2 py-3 mb-6">
      <div class="w-9 h-9 rounded-xl bg-[#C9A96A] text-[#14110A] flex items-center justify-center font-display font-semibold text-xl">
        ₹
      </div>
      <div>
        <div class="font-display font-semibold text-xl tracking-tight text-[#F2F0EA]">UangKu</div>
        <div class="text-[9.5px] uppercase tracking-widest text-[#5E5B66]">Wealth Management</div>
      </div>
    </a>

    <!-- Navigation Menu -->
    <nav class="space-y-1">
      {#each navigationMenuItems as menuItem (menuItem.href)}
        {@const isSelected = activeRoutePath.startsWith(menuItem.href)}
        <a
          href={menuItem.href}
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all {isSelected
            ? 'bg-[#C9A96A]/15 text-[#DFC18A] font-semibold border-l-2 border-[#C9A96A]'
            : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
        >
          <Icon name={menuItem.icon} size={20} className={isSelected ? 'text-[#C9A96A]' : ''} />
          <span>{menuItem.label}</span>
        </a>
      {/each}
    </nav>
  </div>

  <!-- User & Actions Footer -->
  <div class="pt-4 border-t border-white/[0.07] space-y-3">
    <!-- Quick Add Button -->
    <Button
      variant="primary"
      onclick={onopenquickadd}
      className="w-full justify-center py-2.5 text-xs font-semibold"
    >
      <Icon name="add" size={16} />
      <span>Tambah Transaksi</span>
    </Button>

    <div class="flex items-center justify-between px-1">
      <div class="flex items-center gap-2.5">
        <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] flex items-center justify-center text-[#14110A] font-bold text-xs">
          {username.charAt(0).toUpperCase()}
        </div>
        <div class="min-w-0">
          <div class="text-xs font-semibold text-[#F2F0EA] truncate max-w-[90px]">{username}</div>
          <div class="text-[10px] text-[#5E5B66]">Online</div>
        </div>
      </div>
      <div class="flex items-center gap-1">
        <button
          type="button"
          onclick={ontoggleprivacy}
          class="p-1.5 rounded-lg text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5 transition-colors"
          title="Mode Privasi (P)"
        >
          <Icon name={privacyMode ? 'visibility_off' : 'visibility'} size={18} />
        </button>
        <button
          type="button"
          onclick={ontoggletheme}
          class="p-1.5 rounded-lg text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5 transition-colors"
          title="Ganti Tema"
        >
          <Icon name={isDarkMode ? 'light_mode' : 'dark_mode'} size={18} />
        </button>
        <form method="POST" action="/auth/logout" class="inline">
          <button
            type="submit"
            class="p-1.5 rounded-lg text-[#8E8B96] hover:text-red-400 hover:bg-white/5 transition-colors"
            title="Keluar"
          >
            <Icon name="logout" size={18} />
          </button>
        </form>
      </div>
    </div>
  </div>
</aside>

<!-- Hamburger Drawer Component for Mobile -->
<HamburgerDrawer
  isOpen={isMobileDrawerOpen}
  {activeRoutePath}
  {navigationMenuItems}
  {username}
  onclose={() => (isMobileDrawerOpen = false)}
/>
