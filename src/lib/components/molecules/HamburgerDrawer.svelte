<script lang="ts">
  import { Icon } from '../atoms';
  import type { NavigationMenuItem } from './navigation.types';

  interface HamburgerDrawerProperties {
    isOpen: boolean;
    activeRoutePath: string;
    navigationMenuItems: NavigationMenuItem[];
    username?: string;
    fullName?: string;
    onclose: () => void;
  }

  const {
    isOpen,
    activeRoutePath,
    navigationMenuItems,
    username = 'demo',
    fullName = 'Demo User',
    onclose
  }: HamburgerDrawerProperties = $props();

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

  function handleBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      onclose();
    }
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && isOpen) {
      onclose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
  <!-- Backdrop -->
  <div
    role="presentation"
    onclick={handleBackdropClick}
    class="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm md:hidden transition-opacity animate-in fade-in duration-200"
  >
    <!-- Slide-over panel -->
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu Navigasi Mobile"
      class="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-[#101014] border-r border-white/10 shadow-2xl flex flex-col justify-between p-5 transition-transform animate-in slide-in-from-left duration-250"
    >
      <!-- Top Brand & Close Button -->
      <div>
        <div class="flex items-center justify-between pb-5 border-b border-white/[0.07]">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-[#C9A96A] text-[#14110A] flex items-center justify-center font-display font-semibold text-xl">
              ₹
            </div>
            <div>
              <div class="font-display font-semibold text-lg text-[#F2F0EA] tracking-tight">UangKu</div>
              <div class="text-[10px] uppercase tracking-widest text-[#5E5B66]">Wealth Management</div>
            </div>
          </div>
          <button
            type="button"
            onclick={onclose}
            class="w-8 h-8 rounded-lg flex items-center justify-center text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5 transition-colors"
            title="Tutup Menu"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <!-- Navigation Links -->
        <nav class="mt-5 space-y-1">
          {#each navigationMenuItems as menuItem (menuItem.href)}
            {@const isSelected = activeRoutePath.startsWith(menuItem.href)}
            <a
              href={menuItem.href}
              onclick={onclose}
              class="flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors {isSelected
                ? 'bg-[#C9A96A]/15 text-[#DFC18A] font-semibold border-l-2 border-[#C9A96A]'
                : 'text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5'}"
            >
              <Icon name={menuItem.icon} size={20} className={isSelected ? 'text-[#C9A96A]' : ''} />
              <span>{menuItem.label}</span>
            </a>
          {/each}
        </nav>
      </div>

      <!-- Footer User Profile & Logout -->
      <div class="pt-4 border-t border-white/[0.07]">
        <div class="flex items-center gap-3 mb-3">
          <div class="w-9 h-9 rounded-full bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] flex items-center justify-center text-[#14110A] font-bold text-sm select-none">
            {getInitials(fullName || username)}
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-sm font-semibold text-[#F2F0EA] truncate">{fullName || username}</div>
            <div class="text-xs text-[#8E8B96]">{username}</div>
          </div>
        </div>

        <form method="POST" action="/auth/logout">
          <button
            type="submit"
            class="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold text-red-400 bg-red-500/10 hover:bg-red-500/20 transition-colors"
          >
            <Icon name="logout" size={16} />
            <span>Keluar Akun</span>
          </button>
        </form>
      </div>
    </div>
  </div>
{/if}
