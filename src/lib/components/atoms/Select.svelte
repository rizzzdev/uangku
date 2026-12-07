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
			class="h-10 w-full cursor-pointer appearance-none rounded-xl border bg-[#1B1B21] px-3.5 pr-10 text-sm text-[#F2F0EA] transition-all duration-200 outline-none {errorMessage
				? 'border-red-500/80 ring-2 ring-red-500/20'
				: 'border-white/10 focus:border-[#C9A96A] focus:ring-2 focus:ring-[#C9A96A]/20'} disabled:cursor-not-allowed disabled:opacity-50 {className}"
		>
			{#each options as optionItem (optionItem.value)}
				<option value={optionItem.value} class="bg-[#15151A] text-[#F2F0EA]">
					{optionItem.label}
				</option>
			{/each}
		</select>
		<div class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#8E8B96]">
			<Icon name="expand_more" size={20} />
		</div>
	</div>
	{#if errorMessage}
		<p class="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-400">
			<span>{errorMessage}</span>
		</p>
	{/if}
</div>
