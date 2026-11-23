<script lang="ts">
  interface IconProperties {
    name: string;
    size?: number;
    className?: string;
  }

  const { name, size = 20, className = '' }: IconProperties = $props();
</script>

<span 
  class="material-symbols-outlined select-none inline-flex items-center justify-center leading-none {className}"
  style="font-size: {size}px;"
  aria-hidden="true"
>
  {name}
</span>
