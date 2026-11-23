<script lang="ts">
  import Icon from './Icon.svelte';
  import type { SelectOptionItem } from './select.types';

  interface SelectProperties {
    id: string;
    name?: string;
    value?: string;
    options: SelectOptionItem[];
    required?: boolean;
    disabled?: boolean;
    errorMessage?: string;
    onchange?: (event: Event) => void;
    className?: string;
  }

  let {
    id,
    name = id,
    value = $bindable(''),
    options,
    required = false,
    disabled = false,
    errorMessage = '',
    onchange,
    className = ''
  }: SelectProperties = $props();
</script>

<div class="w-full">
  <div class="relative">
    <select
      {id}
      {name}
      bind:value
      {required}
      {disabled}
      {onchange}
      class="w-full px-4 py-3 pr-10 rounded-xl bg-[#1B1B21] text-[#F2F0EA] text-sm outline-none transition-all duration-200 border appearance-none cursor-pointer {errorMessage
        ? 'border-red-500/80 ring-2 ring-red-500/20'
        : 'border-white/10 focus:border-[#C9A96A] focus:ring-2 focus:ring-[#C9A96A]/20'} disabled:opacity-50 disabled:cursor-not-allowed {className}"
    >
      {#each options as optionItem (optionItem.value)}
        <option value={optionItem.value} class="bg-[#15151A] text-[#F2F0EA]">
          {optionItem.label}
        </option>
      {/each}
    </select>
    <div class="absolute right-3 top-3.5 pointer-events-none text-[#8E8B96]">
      <Icon name="expand_more" size={20} />
    </div>
  </div>
  {#if errorMessage}
    <p class="mt-1.5 text-xs text-red-400 flex items-center gap-1 font-medium">
      <span>{errorMessage}</span>
    </p>
  {/if}
</div>
