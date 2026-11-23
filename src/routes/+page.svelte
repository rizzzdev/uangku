<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { ShimmerSkeleton } from '#lib/components/atoms';

  onMount(() => {
    goto('/dashboard');
  });
</script>

<div class="space-y-4 py-12 text-center">
  <div class="max-w-md mx-auto space-y-3">
    <ShimmerSkeleton height="h-8" width="w-48" className="mx-auto" />
    <ShimmerSkeleton height="h-4" width="w-64" className="mx-auto" />
    <ShimmerSkeleton height="h-24" width="w-full" className="rounded-2xl" />
  </div>
</div>
