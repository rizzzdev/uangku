<script lang="ts">
	import type { Snippet } from 'svelte';

	interface FormFieldProperties {
		label: string;
		htmlFor?: string;
		required?: boolean;
		helperText?: string;
		children?: Snippet;
	}

	const { label, htmlFor, required = false, helperText, children }: FormFieldProperties = $props();
</script>

<div class="w-full space-y-1.5">
	<div class="flex min-h-[1.25rem] items-center justify-between gap-2">
		<label
			for={htmlFor}
			class="inline-flex items-center truncate text-xs font-semibold tracking-wider whitespace-nowrap text-[#8E8B96] uppercase"
			title={label}
		>
			<span>{label}</span>
			{#if required}
				<span class="ml-1 font-bold text-red-400">*</span>
			{/if}
		</label>
		{#if helperText}
			<span class="shrink-0 text-[11px] whitespace-nowrap text-[#5E5B66]">{helperText}</span>
		{/if}
	</div>
	{#if children}
		{@render children()}
	{/if}
</div>
