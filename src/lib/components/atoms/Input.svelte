<script lang="ts">
	import Icon from './Icon.svelte';

	interface InputProperties {
		id: string;
		name?: string;
		type?: string;
		value?: string | number;
		placeholder?: string;
		required?: boolean;
		disabled?: boolean;
		readonly?: boolean;
		errorMessage?: string;
		step?: string;
		min?: string | number;
		max?: string | number;
		oninput?: (event: Event) => void;
		onchange?: (event: Event) => void;
		onblur?: (event: FocusEvent) => void;
		onkeydown?: (event: KeyboardEvent) => void;
		className?: string;
	}

	let {
		id,
		name = id,
		type = 'text',
		value = $bindable(''),
		placeholder = '',
		required = false,
		disabled = false,
		readonly = false,
		errorMessage = '',
		step,
		min,
		max,
		oninput,
		onchange,
		onblur,
		onkeydown,
		className = ''
	}: InputProperties = $props();

	let isTouched = $state(false);

	function handleInputEvent(event: Event): void {
		isTouched = true;
		if (oninput) {
			oninput(event);
		}
	}

	function handleChangeEvent(event: Event): void {
		isTouched = true;
		if (onchange) {
			onchange(event);
		}
	}

	function handleBlurEvent(event: FocusEvent): void {
		isTouched = true;
		if (onblur) {
			onblur(event);
		}
	}
</script>

<div class="w-full">
	<div class="relative">
		<input
			{id}
			{name}
			{type}
			bind:value
			{placeholder}
			{required}
			{disabled}
			{readonly}
			{step}
			{min}
			{max}
			oninput={handleInputEvent}
			onchange={handleChangeEvent}
			onblur={handleBlurEvent}
			{onkeydown}
			class="h-10 w-full rounded-xl border bg-[#1B1B21] px-3.5 text-sm text-[#F2F0EA] placeholder-[#5E5B66] transition-all duration-200 outline-none {errorMessage
				? 'border-red-500/80 pr-10 ring-2 ring-red-500/20'
				: 'border-white/10 focus:border-[#C9A96A] focus:ring-2 focus:ring-[#C9A96A]/20'} disabled:cursor-not-allowed disabled:opacity-50 {className}"
		/>
		{#if errorMessage}
			<div class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-red-400">
				<Icon name="error" size={18} />
			</div>
		{/if}
	</div>
	{#if errorMessage}
		<p
			class="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-400 transition-all duration-150"
		>
			<span>{errorMessage}</span>
		</p>
	{/if}
</div>
