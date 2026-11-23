<script lang="ts">
  import { Button, Icon } from '../atoms';

  interface ErrorBannerProperties {
    title?: string;
    errorMessage: string;
    onretry?: () => void;
  }

  const {
    title = 'Terjadi Kesalahan',
    errorMessage,
    onretry
  }: ErrorBannerProperties = $props();
</script>

<div class="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 flex items-start gap-3">
  <div class="text-red-400 flex-none mt-0.5">
    <Icon name="error_outline" size={20} />
  </div>
  <div class="flex-1 min-w-0">
    <h5 class="text-xs font-semibold uppercase tracking-wider text-red-200 mb-0.5">{title}</h5>
    <p class="text-xs text-red-300/90 leading-relaxed">{errorMessage}</p>
  </div>
  {#if onretry}
    <Button
      variant="danger"
      onclick={onretry}
      className="text-xs py-1.5 px-3 flex-none"
    >
      <Icon name="refresh" size={14} />
      <span>Muat Ulang</span>
    </Button>
  {/if}
</div>
