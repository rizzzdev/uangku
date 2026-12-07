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
			<span
				class="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#8E8B96] uppercase"
			>
				{title}
			</span>
			<div class="money mt-2 font-display text-2xl font-semibold tracking-tight text-[#F2F0EA]">
				{amount}
			</div>
			{#if deltaText}
				<div
					class="mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold {deltaStyleMap[
						deltaType
					]}"
				>
					{#if deltaType === 'positive'}
						<Icon name="trending_up" size={14} />
					{:else if deltaType === 'negative'}
						<Icon name="trending_down" size={14} />
					{/if}
					<span class={deltaText.includes('Rp') ? 'money' : ''}>{deltaText}</span>
				</div>
			{/if}
		</div>
		<div
			class="flex h-10 w-10 flex-none items-center justify-center rounded-xl {iconStyleMap[
				iconColorStyle
			]}"
		>
			<Icon name={icon} size={22} />
		</div>
	</div>
</Card>
