<script lang="ts">
  import Icon from './Icon.svelte';
  import Card from './Card.svelte';

  interface MetricCardProperties {
    title: string;
    amount: string;
    icon: string;
    deltaText?: string;
    deltaType?: 'positive' | 'negative' | 'neutral';
    iconColorStyle?: 'gold' | 'green' | 'red' | 'plain';
  }

  const {
    title,
    amount,
    icon,
    deltaText,
    deltaType = 'neutral',
    iconColorStyle = 'gold'
  }: MetricCardProperties = $props();

  const iconStyleMap = {
    gold: 'bg-[#C9A96A]/15 text-[#C9A96A]',
    green: 'bg-emerald-500/15 text-emerald-400',
    red: 'bg-red-500/15 text-red-400',
    plain: 'bg-white/10 text-[#8E8B96]'
  };

  const deltaStyleMap = {
    positive: 'text-emerald-400 bg-emerald-500/10',
    negative: 'text-red-400 bg-red-500/10',
    neutral: 'text-[#8E8B96] bg-white/5'
  };
</script>

<Card isHoverable={true} className="p-5 relative overflow-hidden">
  <div class="flex items-start justify-between">
    <div>
      <span class="text-xs font-semibold uppercase tracking-wider text-[#8E8B96] flex items-center gap-1.5">
        {title}
      </span>
      <div class="text-2xl font-semibold mt-2 tracking-tight text-[#F2F0EA] font-display money">
        {amount}
      </div>
      {#if deltaText}
        <div class="mt-2 inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full {deltaStyleMap[deltaType]}">
          {#if deltaType === 'positive'}
            <Icon name="trending_up" size={14} />
          {:else if deltaType === 'negative'}
            <Icon name="trending_down" size={14} />
          {/if}
          <span>{deltaText}</span>
        </div>
      {/if}
    </div>
    <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-none {iconStyleMap[iconColorStyle]}">
      <Icon name={icon} size={22} />
    </div>
  </div>
</Card>
