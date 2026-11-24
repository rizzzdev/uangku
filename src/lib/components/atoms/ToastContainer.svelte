<script lang="ts">
	import { toast, type ToastType } from '#lib/stores/toast';
	import Icon from './Icon.svelte';

	const iconMap: Record<ToastType, string> = {
		success: 'check_circle',
		error: 'error',
		warning: 'warning',
		info: 'info'
	};

	const styleMap: Record<
		ToastType,
		{ border: string; bg: string; iconColor: string; titleColor: string }
	> = {
		success: {
			border: 'border-emerald-500/30',
			bg: 'bg-emerald-950/40',
			iconColor: 'text-emerald-400',
			titleColor: 'text-emerald-300'
		},
		error: {
			border: 'border-rose-500/30',
			bg: 'bg-rose-950/40',
			iconColor: 'text-rose-400',
			titleColor: 'text-rose-300'
		},
		warning: {
			border: 'border-amber-500/30',
			bg: 'bg-amber-950/40',
			iconColor: 'text-amber-400',
			titleColor: 'text-amber-300'
		},
		info: {
			border: 'border-[#C9A96A]/35',
			bg: 'bg-[#C9A96A]/10',
			iconColor: 'text-[#DFC18A]',
			titleColor: 'text-[#DFC18A]'
		}
	};
</script>

<aside
	class="pointer-events-none fixed right-4 bottom-4 z-[9999] flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
	aria-live="polite"
	aria-label="Pemberitahuan Sistem"
>
	{#each $toast as toastItem (toastItem.id)}
		{@const config = styleMap[toastItem.type]}
		<div
			class="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-md transition-all duration-200 {config.border} {config.bg} bg-[#141419]/95 text-[#F2F0EA]"
			role="alert"
		>
			<div class="mt-0.5 shrink-0 {config.iconColor}">
				<Icon name={iconMap[toastItem.type]} size={20} />
			</div>

			<div class="min-w-0 flex-1 space-y-0.5">
				{#if toastItem.title}
					<h5 class="text-xs font-semibold {config.titleColor} leading-tight">
						{toastItem.title}
					</h5>
				{/if}
				<p class="text-xs text-[#EAE6DF] leading-relaxed">
					{toastItem.message}
				</p>
			</div>

			<button
				type="button"
				onclick={() => toast.remove(toastItem.id)}
				class="shrink-0 rounded-lg p-1 text-[#8E8B96] transition-colors hover:bg-white/10 hover:text-white"
				aria-label="Tutup notifikasi"
			>
				<Icon name="close" size={15} />
			</button>
		</div>
	{/each}
</aside>
