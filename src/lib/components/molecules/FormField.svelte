<script lang="ts">
  import type { Snippet } from 'svelte';

  interface FormFieldProperties {
    label: string;
    htmlFor?: string;
    required?: boolean;
    helperText?: string;
    children?: Snippet;
  }

  const {
    label,
    htmlFor,
    required = false,
    helperText,
    children
  }: FormFieldProperties = $props();
</script>

<div class="space-y-1.5 w-full">
  <div class="min-h-[1.25rem] flex items-center justify-between gap-2">
    <label
      for={htmlFor}
      class="inline-flex items-center text-xs font-semibold tracking-wider uppercase text-[#8E8B96] whitespace-nowrap truncate"
      title={label}
    >
      <span>{label}</span>
      {#if required}
        <span class="text-red-400 font-bold ml-1">*</span>
      {/if}
    </label>
    {#if helperText}
      <span class="text-[11px] text-[#5E5B66] shrink-0 whitespace-nowrap">{helperText}</span>
    {/if}
  </div>
  {#if children}
    {@render children()}
  {/if}
</div>
