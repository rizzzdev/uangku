<script lang="ts">
	import Icon from './Icon.svelte';

	type BadgeVariant =
		| 'income'
		| 'expense'
		| 'transfer'
		| 'debt_payment'
		| 'receivable_disbursement'
		| 'receivable_payment'
		| 'debt_unpaid'
		| 'debt_partial'
		| 'debt_paid'
		| 'gold'
		| 'gray';

	interface BadgeProperties {
		variant?: BadgeVariant;
		text: string;
		icon?: string;
		className?: string;
	}

	const { variant = 'gray', text, icon, className = '' }: BadgeProperties = $props();

	const variantStyles: Record<
		BadgeVariant,
		{ background: string; text: string; iconName: string }
	> = {
		income: {
			background: 'bg-emerald-500/15',
			text: 'text-emerald-400',
			iconName: 'arrow_downward'
		},
		expense: { background: 'bg-red-500/15', text: 'text-red-400', iconName: 'arrow_upward' },
		transfer: { background: 'bg-[#C9A96A]/15', text: 'text-[#DFC18A]', iconName: 'swap_horiz' },
		debt_payment: { background: 'bg-amber-500/15', text: 'text-amber-400', iconName: 'payments' },
		receivable_disbursement: {
			background: 'bg-sky-500/15',
			text: 'text-sky-400',
			iconName: 'call_made'
		},
		receivable_payment: {
			background: 'bg-teal-500/15',
			text: 'text-teal-400',
			iconName: 'call_received'
		},
		debt_unpaid: { background: 'bg-red-500/15', text: 'text-red-400', iconName: 'pending_actions' },
		debt_partial: {
			background: 'bg-amber-500/15',
			text: 'text-amber-400',
			iconName: 'hourglass_top'
		},
		debt_paid: {
			background: 'bg-emerald-500/15',
			text: 'text-emerald-400',
			iconName: 'check_circle'
		},
		gold: { background: 'bg-[#C9A96A]/15', text: 'text-[#DFC18A]', iconName: 'star' },
		gray: {
			background: 'bg-white/5 border border-white/10',
			text: 'text-[#8E8B96]',
			iconName: 'info'
		}
	};

	const selectedConfig = $derived(variantStyles[variant] || variantStyles.gray);
	const activeIconName = $derived(icon || selectedConfig.iconName);
</script>

<span
	class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium select-none {selectedConfig.background} {selectedConfig.text} {className}"
>
	{#if activeIconName}
		<Icon name={activeIconName} size={14} />
	{/if}
	<span>{text}</span>
</span>
