<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Icon } from '../atoms';

  interface ModalDialogProperties {
    isOpen: boolean;
    title: string;
    onclose: () => void;
    children?: Snippet;
    footer?: Snippet;
    maxWidthClass?: string;
  }

  const {
    isOpen,
    title,
    onclose,
    children,
    footer,
    maxWidthClass = 'max-w-3xl'
  }: ModalDialogProperties = $props();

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
  <!-- Dimmed Backdrop -->
  <div
    role="presentation"
    onclick={handleBackdropClick}
    class="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 transition-opacity animate-in fade-in duration-200"
  >
    <!-- Modal Card (Proportional Bottom Sheet on Mobile, Centered Wide Card on Desktop) -->
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-dialog-title"
      class="w-full {maxWidthClass} max-h-[92dvh] sm:max-h-[88vh] flex flex-col bg-[#15151A] border border-white/10 rounded-t-[28px] sm:rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.8)] overflow-hidden transition-all animate-in slide-in-from-bottom-6 sm:slide-in-from-bottom-2 duration-200"
    >
      <!-- Mobile drag indicator pill -->
      <div class="sm:hidden flex justify-center pt-3 pb-1 shrink-0 bg-[#15151A]">
        <div class="w-12 h-1 bg-white/20 rounded-full"></div>
      </div>

      <!-- Header (Sticky at top of modal) -->
      <div class="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-white/[0.08] shrink-0 bg-[#15151A]">
        <h3 id="modal-dialog-title" class="text-base sm:text-lg font-semibold text-[#F2F0EA] font-display tracking-tight">
          {title}
        </h3>
        <button
          type="button"
          onclick={onclose}
          class="w-8 h-8 rounded-xl text-[#8E8B96] hover:text-[#F2F0EA] hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title="Tutup Modal"
        >
          <Icon name="close" size={20} />
        </button>
      </div>

      <!-- Scrollable Body with overscroll containment and prominent custom scrollbar -->
      <div class="p-5 sm:p-6 overflow-y-auto overscroll-contain flex-1 flex flex-col min-h-0 modal-scrollbar">
        {#if children}
          {@render children()}
        {/if}
      </div>

      <!-- Dedicated Footer (Fixed at bottom of modal card, never overlapping inputs) -->
      {#if footer}
        <div class="px-5 sm:px-6 py-3.5 sm:py-4 border-t border-white/[0.08] bg-[#15151A] flex items-center justify-end gap-2.5 shrink-0">
          {@render footer()}
        </div>
      {/if}
    </div>
  </div>
{/if}
