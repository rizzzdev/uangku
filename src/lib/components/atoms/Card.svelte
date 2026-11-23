<script lang="ts">
  import type { Snippet } from 'svelte';

  interface CardProperties {
    children?: Snippet;
    className?: string;
    isHoverable?: boolean;
    onclick?: (event: MouseEvent) => void;
  }

  const {
    children,
    className = '',
    isHoverable = false,
    onclick
  }: CardProperties = $props();

  function handleKeydown(event: KeyboardEvent): void {
    if (onclick && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      onclick(event as unknown as MouseEvent);
    }
  }
</script>

{#if onclick}
  <div
    role="button"
    tabindex={0}
    {onclick}
    onkeydown={handleKeydown}
    class="bg-[#15151A] border border-white/[0.07] rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all duration-200 {isHoverable
      ? 'hover:border-white/20 hover:-translate-y-0.5 cursor-pointer'
      : ''} {className}"
  >
    {#if children}
      {@render children()}
    {/if}
  </div>
{:else}
  <div
    class="bg-[#15151A] border border-white/[0.07] rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all duration-200 {isHoverable
      ? 'hover:border-white/20 hover:-translate-y-0.5'
      : ''} {className}"
  >
    {#if children}
      {@render children()}
    {/if}
  </div>
{/if}
