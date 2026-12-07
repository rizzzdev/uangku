<script lang="ts">
	import Icon from './Icon.svelte';

	interface CurrencyInputProperties {
		id: string;
		name?: string;
		value?: string | number;
		placeholder?: string;
		required?: boolean;
		disabled?: boolean;
		readonly?: boolean;
		errorMessage?: string;
		className?: string;
		oninput?: (event: Event) => void;
		onblur?: (event: FocusEvent) => void;
	}

	let {
		id,
		name = id,
		value = $bindable(''),
		placeholder = '0',
		required = false,
		disabled = false,
		readonly = false,
		errorMessage = '',
		className = '',
		oninput,
		onblur
	}: CurrencyInputProperties = $props();

	let inputElement = $state<HTMLInputElement | null>(null);
	let displayValue = $state('');
	let rawNumericString = $state('');

	function formatNumberString(digitsOnly: string): string {
		if (!digitsOnly) {
			return '';
		}
		const normalizedDigits = digitsOnly.replace(/^0+(?=\d)/, '');
		return normalizedDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
	}

	function calculateCursorPosition(
		previousRawText: string,
		newFormattedText: string,
		previousCursor: number
	): number {
		let digitsBeforeCursor = 0;
		for (let index = 0; index < previousCursor && index < previousRawText.length; index++) {
			if (/\d/.test(previousRawText[index])) {
				digitsBeforeCursor++;
			}
		}

		if (digitsBeforeCursor === 0) {
			return 0;
		}

		let countedDigits = 0;
		for (let index = 0; index < newFormattedText.length; index++) {
			if (/\d/.test(newFormattedText[index])) {
				countedDigits++;
				if (countedDigits === digitsBeforeCursor) {
					return index + 1;
				}
			}
		}

		return newFormattedText.length;
	}

	// Keep display value synchronized when value prop changes from parent
	$effect(() => {
		const stringifiedValue = value !== undefined && value !== null ? String(value) : '';
		const digitsOnly = stringifiedValue.replace(/\D/g, '');
		const normalizedDigits = digitsOnly.replace(/^0+(?=\d)/, '');

		if (normalizedDigits !== rawNumericString) {
			rawNumericString = normalizedDigits;
			displayValue = formatNumberString(normalizedDigits);
		}
	});

	function handleInputElement(event: Event): void {
		const targetElement = event.currentTarget as HTMLInputElement;
		const currentCursor = targetElement.selectionStart ?? targetElement.value.length;
		const rawCurrentValue = targetElement.value;
		const digitsOnly = rawCurrentValue.replace(/\D/g, '');
		const normalizedDigits = digitsOnly.replace(/^0+(?=\d)/, '');

		rawNumericString = normalizedDigits;
		const formattedResult = formatNumberString(normalizedDigits);
		displayValue = formattedResult;

		// Update bound value to clean numeric value without separators
		if (typeof value === 'number') {
			value = normalizedDigits ? Number(normalizedDigits) : 0;
		} else {
			value = normalizedDigits;
		}

		const newCursor = calculateCursorPosition(rawCurrentValue, formattedResult, currentCursor);
		requestAnimationFrame(() => {
			if (inputElement) {
				inputElement.setSelectionRange(newCursor, newCursor);
			}
		});

		if (oninput) {
			oninput(event);
		}
	}

	function handleKeyDownEvent(event: KeyboardEvent): void {
		if (event.key === 'Backspace' && inputElement) {
			const selectionStart = inputElement.selectionStart;
			const selectionEnd = inputElement.selectionEnd;

			if (selectionStart !== null && selectionStart === selectionEnd && selectionStart > 1) {
				if (inputElement.value[selectionStart - 1] === '.') {
					event.preventDefault();
					const textBefore = inputElement.value.slice(0, selectionStart - 2);
					const textAfter = inputElement.value.slice(selectionStart);
					const combinedText = textBefore + textAfter;
					const digitsOnly = combinedText.replace(/\D/g, '');
					const normalizedDigits = digitsOnly.replace(/^0+(?=\d)/, '');

					rawNumericString = normalizedDigits;
					const formattedResult = formatNumberString(normalizedDigits);
					displayValue = formattedResult;

					if (typeof value === 'number') {
						value = normalizedDigits ? Number(normalizedDigits) : 0;
					} else {
						value = normalizedDigits;
					}

					const targetCursor = Math.max(0, selectionStart - 2);
					const newCursor = calculateCursorPosition(combinedText, formattedResult, targetCursor);
					requestAnimationFrame(() => {
						if (inputElement) {
							inputElement.setSelectionRange(newCursor, newCursor);
						}
					});

					if (oninput) {
						oninput(event);
					}
				}
			}
		}
	}

	function handleBlurElement(event: FocusEvent): void {
		if (onblur) {
			onblur(event);
		}
	}
</script>

<div class="w-full">
	<!-- Hidden input for standard Form Data submission -->
	<input type="hidden" {name} value={rawNumericString} {disabled} />

	<div class="relative">
		<!-- Currency Badge Prefix (Rp) -->
		<div
			class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5"
			aria-hidden="true"
		>
			<span class="text-xs font-semibold tracking-wider text-[#C9A96A]">Rp</span>
		</div>

		<!-- Formatted Interactive Input -->
		<input
			bind:this={inputElement}
			{id}
			type="text"
			inputmode="numeric"
			value={displayValue}
			{placeholder}
			{required}
			{disabled}
			{readonly}
			oninput={handleInputElement}
			onkeydown={handleKeyDownEvent}
			onblur={handleBlurElement}
			class="h-10 w-full rounded-xl border bg-[#1B1B21] pr-4 pl-10 text-sm text-[#F2F0EA] placeholder-[#5E5B66] transition-all duration-200 outline-none {errorMessage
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
