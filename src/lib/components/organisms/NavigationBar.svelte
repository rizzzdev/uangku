<script lang="ts">
	import { Button, Icon } from '../atoms';
	import { HamburgerDrawer, type NavigationMenuItem } from '../molecules';

	interface NavigationBarProperties {
		activeRoutePath: string;
		username?: string;
		privacyMode: boolean;
		isDarkMode: boolean;
		ontoggleprivacy: () => void;
		ontoggletheme: () => void;
		onopenquickadd: () => void;
	}

	let {
		activeRoutePath,
		username = 'demo',
		privacyMode = $bindable(false),
		isDarkMode = $bindable(true),
		ontoggleprivacy,
		ontoggletheme,
		onopenquickadd
	}: NavigationBarProperties = $props();

	let isMobileDrawerOpen = $state(false);

	const navigationMenuItems: NavigationMenuItem[] = [
		{ href: '/dashboard', label: 'Dashboard', icon: 'space_dashboard' },
		{ href: '/analytics', label: 'Analitik', icon: 'analytics' },
		{ href: '/transactions', label: 'Transaksi', icon: 'receipt_long' },
		{ href: '/accounts', label: 'Rekening', icon: 'account_balance_wallet' },
		{ href: '/budgets', label: 'Budget', icon: 'pie_chart' },
		{ href: '/debts', label: 'Utang & Piutang', icon: 'account_balance' },
		{ href: '/reports', label: 'Rekap & Laporan', icon: 'summarize' }
	];
</script>

<!-- Mobile Topbar (< 768px) -->
<header
	class="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.07] bg-[#101014] px-4 py-3 backdrop-blur-md md:hidden"
>
	<div class="flex items-center gap-2.5">
		<button
			type="button"
			onclick={() => (isMobileDrawerOpen = true)}
			class="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#F2F0EA] transition-all hover:bg-white/10 active:scale-95"
			aria-label="Buka Menu"
		>
			<Icon name="menu" size={22} />
		</button>
		<a href="/dashboard" class="flex items-center gap-2">
			<div
				class="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C9A96A] font-display text-base font-semibold text-[#14110A]"
			>
				₹
			</div>
			<span class="font-display text-base font-semibold tracking-tight text-[#F2F0EA]">UangKu</span>
		</a>
	</div>

	<div class="flex items-center gap-1.5">
		<button
			type="button"
			onclick={ontoggleprivacy}
			class="flex h-8 w-8 items-center justify-center rounded-lg text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
			title="Mode Privasi (P)"
		>
			<Icon name={privacyMode ? 'visibility_off' : 'visibility'} size={19} />
		</button>
		<button
			type="button"
			onclick={ontoggletheme}
			class="flex h-8 w-8 items-center justify-center rounded-lg text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
			title="Ganti Tema"
		>
			<Icon name={isDarkMode ? 'light_mode' : 'dark_mode'} size={19} />
		</button>
		<Button
			variant="primary"
			onclick={onopenquickadd}
			className="p-2 sm:px-3 text-xs flex items-center gap-1"
			title="Tambah Transaksi"
		>
			<Icon name="add" size={18} />
			<span class="hidden sm:inline">Transaksi</span>
		</Button>
	</div>
</header>

<!-- Desktop Sidebar (>= 768px) -->
<aside
	class="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col justify-between border-r border-white/[0.07] bg-[#101014] p-5 md:flex"
>
	<div>
		<!-- Brand -->
		<a href="/dashboard" class="mb-6 flex items-center gap-3 px-2 py-3">
			<div
				class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C9A96A] font-display text-xl font-semibold text-[#14110A]"
			>
				₹
			</div>
			<div>
				<div class="font-display text-xl font-semibold tracking-tight text-[#F2F0EA]">UangKu</div>
				<div class="text-[9.5px] tracking-widest text-[#5E5B66] uppercase">Wealth Management</div>
			</div>
		</a>

		<!-- Navigation Menu -->
		<nav class="space-y-1">
			{#each navigationMenuItems as menuItem (menuItem.href)}
				{@const isSelected = activeRoutePath.startsWith(menuItem.href)}
				<a
					href={menuItem.href}
					class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all {isSelected
						? 'border-l-2 border-[#C9A96A] bg-[#C9A96A]/15 font-semibold text-[#DFC18A]'
						: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
				>
					<Icon name={menuItem.icon} size={20} className={isSelected ? 'text-[#C9A96A]' : ''} />
					<span>{menuItem.label}</span>
				</a>
			{/each}
		</nav>
	</div>

	<!-- User & Actions Footer -->
	<div class="space-y-3 border-t border-white/[0.07] pt-4">
		<!-- Quick Add Button -->
		<Button
			variant="primary"
			onclick={onopenquickadd}
			className="w-full justify-center py-2.5 text-xs font-semibold"
		>
			<Icon name="add" size={16} />
			<span>Tambah Transaksi</span>
		</Button>

		<div class="flex items-center justify-between px-1">
			<div class="flex items-center gap-2.5">
				<div
					class="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] text-xs font-bold text-[#14110A]"
				>
					{username.charAt(0).toUpperCase()}
				</div>
				<div class="min-w-0">
					<div class="max-w-[90px] truncate text-xs font-semibold text-[#F2F0EA]">{username}</div>
					<div class="text-[10px] text-[#5E5B66]">Online</div>
				</div>
			</div>
			<div class="flex items-center gap-1">
				<button
					type="button"
					onclick={ontoggleprivacy}
					class="rounded-lg p-1.5 text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
					title="Mode Privasi (P)"
				>
					<Icon name={privacyMode ? 'visibility_off' : 'visibility'} size={18} />
				</button>
				<button
					type="button"
					onclick={ontoggletheme}
					class="rounded-lg p-1.5 text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
					title="Ganti Tema"
				>
					<Icon name={isDarkMode ? 'light_mode' : 'dark_mode'} size={18} />
				</button>
				<form method="POST" action="/auth/logout" class="inline">
					<button
						type="submit"
						class="rounded-lg p-1.5 text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-red-400"
						title="Keluar"
					>
						<Icon name="logout" size={18} />
					</button>
				</form>
			</div>
		</div>
	</div>
</aside>

<!-- Hamburger Drawer Component for Mobile -->
<HamburgerDrawer
	isOpen={isMobileDrawerOpen}
	{activeRoutePath}
	{navigationMenuItems}
	{username}
	onclose={() => (isMobileDrawerOpen = false)}
/>
