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
	<div class="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#5E5B66]">
		<Icon name="search" size={18} />
	</div>
	<input
		type="text"
		{placeholder}
		bind:value
		oninput={handleInput}
		class="h-10 w-full rounded-xl border border-white/10 bg-[#1B1B21] pr-9 pl-10 text-sm text-[#F2F0EA] placeholder-[#5E5B66] transition-all duration-200 outline-none focus:border-[#C9A96A] focus:ring-2 focus:ring-[#C9A96A]/20"
	/>
	{#if value}
		<button
			type="button"
			onclick={handleClear}
			class="absolute inset-y-0 right-3 flex items-center rounded-md p-0.5 text-[#8E8B96] transition-colors hover:text-[#F2F0EA]"
			title="Bersihkan pencarian"
		>
			<Icon name="close" size={16} />
		</button>
	{/if}
</div>
