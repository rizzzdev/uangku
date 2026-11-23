<script lang="ts">
	import { Button, Icon } from '../atoms';

	interface QuickLoginHelperProperties {
		onselectcredentials?: (selectedUsername: string, selectedPasswordHash: string) => void;
	}

	const { onselectcredentials }: QuickLoginHelperProperties = $props();

	function triggerQuickLogin(username: string, passwordText: string): void {
		if (onselectcredentials) {
			onselectcredentials(username, passwordText);
		}
	}
</script>

<div
	class="mt-6 rounded-2xl border border-dashed border-[#C9A96A]/40 bg-[#C9A96A]/10 p-4 text-[#DFC18A]"
>
	<div class="mb-2 flex items-center gap-2 text-xs font-medium">
		<Icon name="auto_awesome" size={18} />
		<span class="font-semibold tracking-wider uppercase">Quick Login (One-Click Seed Helper)</span>
	</div>
	<p class="mb-3 text-xs text-[#8E8B96]">
		Gunakan tombol pintas di bawah untuk menguji prototipe tanpa mengetik manual:
	</p>
	<div class="flex flex-wrap gap-2">
		<Button
			variant="secondary"
			onclick={() => triggerQuickLogin('demo', 'demo')}
			className="text-xs py-1.5 px-3 bg-[#1B1B21] border-[#C9A96A]/30 text-[#F2F0EA] hover:border-[#C9A96A]"
		>
			<Icon name="person" size={14} className="text-[#C9A96A]" />
			<span>Masuk sebagai User Demo</span>
		</Button>
	</div>
</div>
