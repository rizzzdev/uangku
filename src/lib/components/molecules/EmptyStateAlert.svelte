<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Icon } from '../atoms';

  interface EmptyStateAlertProperties {
    title: string;
    description: string;
    icon?: string;
    actionSnippet?: Snippet;
  }

  const {
    title,
    description,
    icon = 'inbox',
    actionSnippet
  }: EmptyStateAlertProperties = $props();
</script>

<div class="flex flex-col items-center justify-center py-12 px-4 text-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02]">
  <div class="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-[#5E5B66] mb-4">
    <Icon name={icon} size={28} />
  </div>
  <h4 class="text-sm font-semibold text-[#F2F0EA] mb-1">{title}</h4>
  <p class="text-xs text-[#8E8B96] max-w-sm mb-5 leading-relaxed">{description}</p>
  {#if actionSnippet}
    {@render actionSnippet()}
  {/if}
</div>
