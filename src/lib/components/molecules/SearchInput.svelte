<script lang="ts">
  import { Icon } from '../atoms';

  interface SearchInputProperties {
    value?: string;
    placeholder?: string;
    onsearch?: (query: string) => void;
    className?: string;
  }

  let {
    value = $bindable(''),
    placeholder = 'Cari deskripsi...',
    onsearch,
    className = ''
  }: SearchInputProperties = $props();

  function handleInput(event: Event): void {
    const targetElement = event.target as HTMLInputElement;
    value = targetElement.value;
    if (onsearch) {
      onsearch(value);
    }
  }

  function handleClear(): void {
    value = '';
    if (onsearch) {
      onsearch('');
    }
  }
</script>

<div class="relative w-full max-w-xs {className}">
  <div class="absolute left-3.5 top-3 text-[#5E5B66] pointer-events-none">
    <Icon name="search" size={18} />
  </div>
  <input
    type="text"
    {placeholder}
    bind:value
    oninput={handleInput}
    class="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#1B1B21] text-[#F2F0EA] placeholder-[#5E5B66] text-sm outline-none border border-white/10 focus:border-[#C9A96A] focus:ring-2 focus:ring-[#C9A96A]/20 transition-all duration-200"
  />
  {#if value}
    <button
      type="button"
      onclick={handleClear}
      class="absolute right-3 top-2.5 text-[#8E8B96] hover:text-[#F2F0EA] p-0.5 rounded-md transition-colors"
      title="Bersihkan pencarian"
    >
      <Icon name="close" size={16} />
    </button>
  {/if}
</div>
