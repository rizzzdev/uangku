<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Icon } from '../atoms';

	interface EmptyStateAlertProperties {
		title: string;
		description: string;
		icon?: string;
		actionSnippet?: Snippet;
	}

	const { title, description, icon = 'inbox', actionSnippet }: EmptyStateAlertProperties = $props();
</script>

<div
	class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-12 text-center"
>
	<div
		class="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-[#5E5B66]"
	>
		<Icon name={icon} size={28} />
	</div>
	<h4 class="mb-1 text-sm font-semibold text-[#F2F0EA]">{title}</h4>
	<p class="mb-5 max-w-sm text-xs leading-relaxed text-[#8E8B96]">{description}</p>
	{#if actionSnippet}
		{@render actionSnippet()}
	{/if}
</div>
