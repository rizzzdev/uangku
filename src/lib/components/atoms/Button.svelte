<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
  type ButtonType = 'button' | 'submit' | 'reset';

  interface ButtonProperties {
    variant?: ButtonVariant;
    type?: ButtonType;
    disabled?: boolean;
    isLoading?: boolean;
    loadingText?: string;
    form?: string;
    onclick?: (event: MouseEvent) => void;
    children?: Snippet;
    className?: string;
    title?: string;
  }

  const {
    variant = 'secondary',
    type = 'button',
    disabled = false,
    isLoading = false,
    loadingText = 'Memproses...',
    form,
    onclick,
    children,
    className = '',
    title
  }: ButtonProperties = $props();

  const variantStyles: Record<ButtonVariant, string> = {
    primary: 'bg-[#C9A96A] hover:bg-[#DFC18A] text-[#14110A] font-semibold shadow-sm hover:shadow-[0_8px_24px_rgba(201,169,106,0.22)] active:scale-[0.98]',
    secondary: 'bg-[#1B1B21] hover:bg-[#25252D] text-[#F2F0EA] border border-white/10 hover:border-white/20 active:scale-[0.98]',
    danger: 'bg-red-500/15 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 active:scale-[0.98]',
    ghost: 'bg-transparent hover:bg-white/5 text-[#8E8B96] hover:text-[#F2F0EA]'
  };
</script>

<button
  {type}
  {form}
  disabled={disabled || isLoading}
  {title}
  {onclick}
  class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none select-none {variantStyles[variant]} {className}"
>
  {#if isLoading}
    <Icon name="progress_activity" size={18} className="animate-spin" />
    <span>{loadingText}</span>
  {:else if children}
    {@render children()}
  {/if}
</button>
