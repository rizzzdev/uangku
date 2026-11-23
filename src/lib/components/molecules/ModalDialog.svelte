<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Icon } from '../atoms';

	interface ModalDialogProperties {
		isOpen: boolean;
		title: string;
		onclose: () => void;
		children?: Snippet;
		footer?: Snippet;
		maxWidthClass?: string;
	}

	const {
		isOpen,
		title,
		onclose,
		children,
		footer,
		maxWidthClass = 'max-w-3xl'
	}: ModalDialogProperties = $props();

	function handleBackdropClick(event: MouseEvent): void {
		if (event.target === event.currentTarget) {
			onclose();
		}
	}

	function handleKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape' && isOpen) {
			onclose();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
	<!-- Dimmed Backdrop -->
	<div
		role="presentation"
		onclick={handleBackdropClick}
		class="animate-in fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-xs transition-opacity duration-200 sm:items-center sm:p-4 md:p-6"
	>
		<!-- Modal Card (Proportional Bottom Sheet on Mobile, Centered Wide Card on Desktop) -->
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="modal-dialog-title"
			class="w-full {maxWidthClass} animate-in slide-in-from-bottom-6 sm:slide-in-from-bottom-2 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-[#15151A] shadow-[0_24px_70px_rgba(0,0,0,0.8)] transition-all duration-200 sm:max-h-[88vh] sm:rounded-2xl"
		>
			<!-- Mobile drag indicator pill -->
			<div class="flex shrink-0 justify-center bg-[#15151A] pt-3 pb-1 sm:hidden">
				<div class="h-1 w-12 rounded-full bg-white/20"></div>
			</div>

			<!-- Header (Sticky at top of modal) -->
			<div
				class="flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#15151A] px-5 py-3.5 sm:px-6 sm:py-4"
			>
				<h3
					id="modal-dialog-title"
					class="font-display text-base font-semibold tracking-tight text-[#F2F0EA] sm:text-lg"
				>
					{title}
				</h3>
				<button
					type="button"
					onclick={onclose}
					class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
					title="Tutup Modal"
				>
					<Icon name="close" size={20} />
				</button>
			</div>

			<!-- Scrollable Body with overscroll containment and prominent custom scrollbar -->
			<div
				class="modal-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-5 sm:p-6"
			>
				{#if children}
					{@render children()}
				{/if}
			</div>

			<!-- Dedicated Footer (Fixed at bottom of modal card, never overlapping inputs) -->
			{#if footer}
				<div
					class="flex shrink-0 items-center justify-end gap-2.5 border-t border-white/[0.08] bg-[#15151A] px-5 py-3.5 sm:px-6 sm:py-4"
				>
					{@render footer()}
				</div>
			{/if}
		</div>
	</div>
{/if}
