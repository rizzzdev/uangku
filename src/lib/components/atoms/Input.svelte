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
    onblur?: (event: FocusEvent) => void;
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
    onblur,
    className = ''
  }: InputProperties = $props();

  let isTouched = $state(false);

  function handleInputEvent(event: Event): void {
    isTouched = true;
    if (oninput) {
      oninput(event);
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
      onblur={handleBlurEvent}
      class="w-full px-4 py-3 rounded-xl bg-[#1B1B21] text-[#F2F0EA] placeholder-[#5E5B66] text-sm outline-none transition-all duration-200 border {errorMessage
        ? 'border-red-500/80 ring-2 ring-red-500/20'
        : 'border-white/10 focus:border-[#C9A96A] focus:ring-2 focus:ring-[#C9A96A]/20'} disabled:opacity-50 disabled:cursor-not-allowed {className}"
    />
    {#if errorMessage}
      <div class="absolute right-3 top-3.5 text-red-400 pointer-events-none">
        <Icon name="error" size={18} />
      </div>
    {/if}
  </div>
  {#if errorMessage}
    <p class="mt-1.5 text-xs text-red-400 flex items-center gap-1 font-medium transition-all duration-150">
      <span>{errorMessage}</span>
    </p>
  {/if}
</div>
