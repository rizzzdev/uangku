<script lang="ts">
	import { Button, Icon } from '../atoms';

	interface ErrorBannerProperties {
		title?: string;
		errorMessage: string;
		onretry?: () => void;
	}

	const { title = 'Terjadi Kesalahan', errorMessage, onretry }: ErrorBannerProperties = $props();
</script>

<div
	class="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-300"
>
	<div class="mt-0.5 flex-none text-red-400">
		<Icon name="error_outline" size={20} />
	</div>
	<div class="min-w-0 flex-1">
		<h5 class="mb-0.5 text-xs font-semibold tracking-wider text-red-200 uppercase">{title}</h5>
		<p class="text-xs leading-relaxed text-red-300/90">{errorMessage}</p>
	</div>
	{#if onretry}
		<Button variant="danger" onclick={onretry} className="text-xs py-1.5 px-3 flex-none">
			<Icon name="refresh" size={14} />
			<span>Muat Ulang</span>
		</Button>
	{/if}
</div>
