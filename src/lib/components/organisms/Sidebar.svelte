<script lang="ts">
	import { page } from '$app/state';
	import { Button, Icon } from '../atoms';
	import type { NavigationMenuItem } from '../molecules';

	interface SidebarProperties {
		username?: string;
		fullName?: string;
		onopenquickadd: () => void;
		className?: string;
	}

	const {
		username = 'demo',
		fullName = 'Demo User',
		onopenquickadd,
		className = ''
	}: SidebarProperties = $props();

	function getInitials(nameInput: string): string {
		const nameWords = nameInput.trim().split(/\s+/).filter(Boolean);
		if (nameWords.length >= 2) {
			return (nameWords[0][0] + nameWords[1][0]).toUpperCase();
		}
		if (nameWords.length === 1) {
			return nameWords[0].slice(0, 2).toUpperCase();
		}
		return 'DU';
	}

	const currentPath = $derived(page.url.pathname);

	const navigationMenuItems: NavigationMenuItem[] = [
		{ href: '/dashboard', label: 'Dashboard', icon: 'space_dashboard' },
		{ href: '/analytics', label: 'Analitik', icon: 'analytics' },
		{ href: '/transactions', label: 'Transaksi', icon: 'receipt_long' },
		{ href: '/accounts', label: 'Rekening', icon: 'account_balance_wallet' },
		{ href: '/budgets', label: 'Budget', icon: 'pie_chart' },
		{ href: '/goals', label: 'Target & Kantong', icon: 'flag' },
		{ href: '/recurring', label: 'Rutin & Langganan', icon: 'event_repeat' },
		{ href: '/categories', label: 'Kategori', icon: 'category' },
		{ href: '/debts', label: 'Utang & Piutang', icon: 'account_balance' },
		{ href: '/reports', label: 'Rekap & Laporan', icon: 'summarize' },
		{ href: '/profile', label: 'Profil Pengguna', icon: 'manage_accounts' }
	];
</script>

<aside
	class="sticky top-16 hidden h-[calc(100dvh-4rem)] max-h-[calc(100dvh-4rem)] w-64 shrink-0 flex-col justify-between overflow-hidden border-r border-white/10 bg-[#101014] p-4 transition-colors md:flex {className}"
>
	<!-- Navigation Links Section -->
	<div class="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain pr-1">
		<div class="shrink-0 px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#5E5B66] uppercase">
			Menu Navigasi
		</div>

		{#each navigationMenuItems as item (item.href)}
			{@const isActive =
				currentPath === item.href ||
				(item.href !== '/dashboard' && currentPath.startsWith(item.href))}
			<a
				href={item.href}
				class="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-all duration-150 {isActive
					? 'border-l-2 border-[#C9A96A] bg-[#C9A96A]/15 font-semibold text-[#DFC18A] shadow-xs'
					: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
			>
				<Icon
					name={item.icon}
					size={20}
					className={isActive ? 'text-[#C9A96A]' : 'text-[#8E8B96]'}
				/>
				<span>{item.label}</span>
			</a>
		{/each}
	</div>

	<!-- Bottom Section: Quick Add, User Profile Card & Logout (Matching voter layout) -->
	<div class="shrink-0 space-y-2.5 border-t border-white/10 pt-3">
		<Button
			variant="primary"
			onclick={onopenquickadd}
			className="w-full justify-center py-2.5 text-xs font-semibold gap-1.5"
		>
			<Icon name="add" size={16} />
			<span>Tambah Transaksi</span>
		</Button>

		<a
			href="/profile"
			class="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#17171C] p-3 shadow-xs transition-colors hover:border-[#C9A96A]/40 hover:bg-white/[0.04]"
			title="Buka Pengaturan Profil Pengguna"
		>
			<div
				class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] text-xs font-bold text-[#14110A] select-none"
			>
				{getInitials(fullName || username)}
			</div>
			<div class="flex min-w-0 flex-1 flex-col">
				<span class="truncate text-xs leading-tight font-bold text-[#F2F0EA]">
					{fullName || username}
				</span>
				<span class="mt-0.5 truncate text-[10px] text-[#8E8B96]">{username}</span>
			</div>
			<Icon name="chevron_right" size={16} className="text-[#5E5B66]" />
		</a>

		<!-- Clear Logout Button with Text and Icon -->
		<form method="POST" action="/auth/logout" class="w-full">
			<button
				type="submit"
				class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 py-2 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/20"
			>
				<Icon name="logout" size={16} />
				<span>Keluar Akun</span>
			</button>
		</form>
	</div>
</aside>
