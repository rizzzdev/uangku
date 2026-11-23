<script lang="ts">
  interface ShimmerSkeletonProperties {
    height?: string;
    width?: string;
    rounded?: string;
    className?: string;
  }

  const {
    height = 'h-5',
    width = 'w-full',
    rounded = 'rounded-lg',
    className = ''
  }: ShimmerSkeletonProperties = $props();
</script>

<div
  class="animate-pulse bg-white/10 {height} {width} {rounded} {className}"
  aria-hidden="true"
></div>
