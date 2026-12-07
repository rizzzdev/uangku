<script lang="ts">
	import { page } from '$app/state';
	import { Button, Icon } from '../atoms';
	import type { NavigationMenuItem } from '../molecules';

	interface NavbarProperties {
		username?: string;
		fullName?: string;
		privacyMode: boolean;
		isDarkMode: boolean;
		ontoggleprivacy: () => void;
		ontoggletheme: () => void;
		onopenquickadd: () => void;
	}

	let {
		username = 'demo',
		fullName = 'Demo User',
		privacyMode = $bindable(false),
		isDarkMode = $bindable(true),
		ontoggleprivacy,
		ontoggletheme,
		onopenquickadd
	}: NavbarProperties = $props();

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

	let isMobileDrawerOpen = $state(false);
	let isNotifOpen = $state(false);
	let unreadCount = $state(0);
	let notifications = $state<
		Array<{ id: string; title: string; message: string; actionUrl?: string | null; isRead: boolean }>
	>([]);

	async function loadNotifications(): Promise<void> {
		try {
			const resp = await fetch('/api/notifications');
			if (resp.ok) {
				const json = (await resp.json()) as {
					notifications: typeof notifications;
					unreadCount: number;
				};
				notifications = json.notifications;
				unreadCount = json.unreadCount;
			}
		} catch {
			// Abaikan jika offline
		}
	}

	async function markAllRead(): Promise<void> {
		try {
			await fetch('/api/notifications', { method: 'POST', body: '{}' });
			notifications = notifications.map((n) => ({ ...n, isRead: true }));
			unreadCount = 0;
		} catch {
			// Abaikan
		}
	}

	$effect(() => {
		if (typeof window !== 'undefined') {
			void loadNotifications();
		}
	});

	const currentPath = $derived(page.url.pathname);

	const navigationMenuItems: NavigationMenuItem[] = [
		{ href: '/dashboard', label: 'Dashboard', icon: 'space_dashboard' },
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

	function closeMobileDrawer(): void {
		isMobileDrawerOpen = false;
	}

	function handleKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape' && isMobileDrawerOpen) {
			closeMobileDrawer();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Sticky Topbar Header (Full Width matching voter pattern) -->
<header
	class="sticky top-0 z-30 w-full border-b border-white/[0.08] bg-[#101014]/95 backdrop-blur-md transition-colors"
>
	<div class="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
		<!-- Brand Title & Logo -->
		<div class="flex items-center gap-3">
			<a href="/dashboard" class="flex items-center gap-2.5 transition-opacity hover:opacity-90">
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] font-display text-xl font-bold text-[#14110A] shadow-xs"
				>
					₹
				</div>
				<div class="flex flex-col items-start justify-center">
					<span
						class="font-display text-lg leading-none font-semibold tracking-tight text-[#F2F0EA]"
					>
						UangKu
					</span>
					<span class="mt-0.5 text-[9.5px] leading-tight tracking-widest text-[#8E8B96] uppercase">
						Wealth Management
					</span>
				</div>
			</a>
		</div>

		<!-- Desktop Right Controls -->
		<div class="hidden items-center gap-2.5 md:flex">
			<!-- Notification Bell -->
			<div class="relative">
				<button
					type="button"
					onclick={() => {
						isNotifOpen = !isNotifOpen;
						if (isNotifOpen) void loadNotifications();
					}}
					class="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#17171C] text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
					title="Notifikasi & Peringatan"
				>
					<Icon name="notifications" size={18} />
					{#if unreadCount > 0}
						<span
							class="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white"
						>
							{unreadCount}
						</span>
					{/if}
				</button>

				{#if isNotifOpen}
					<div
						class="absolute right-0 mt-2 w-80 rounded-2xl border border-white/10 bg-[#15151A] p-3 shadow-2xl z-50"
					>
						<div class="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
							<span class="text-xs font-semibold text-[#F2F0EA]">Notifikasi Proaktif</span>
							{#if unreadCount > 0}
								<button
									type="button"
									onclick={markAllRead}
									class="cursor-pointer text-[11px] text-[#C9A96A] hover:underline"
								>
									Tandai dibaca
								</button>
							{/if}
						</div>
						<div class="max-h-64 space-y-2 overflow-y-auto">
							{#if notifications.length === 0}
								<p class="py-4 text-center text-xs text-[#8E8B96]">Tidak ada notifikasi.</p>
							{:else}
								{#each notifications as notif (notif.id)}
									<a
										href={notif.actionUrl || '/dashboard'}
										onclick={() => (isNotifOpen = false)}
										class="block rounded-xl border border-white/5 p-2.5 text-xs transition-colors hover:bg-white/5 {notif.isRead
											? 'opacity-60'
											: 'bg-[#C9A96A]/5 border-[#C9A96A]/20'}"
									>
										<div class="font-semibold text-[#F2F0EA]">{notif.title}</div>
										<div class="mt-0.5 text-[11px] text-[#8E8B96]">{notif.message}</div>
									</a>
								{/each}
							{/if}
						</div>
					</div>
				{/if}
			</div>

			<!-- Privacy Toggle -->
			<button
				type="button"
				onclick={ontoggleprivacy}
				class="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#17171C] px-2.5 text-xs text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
				title="Mode Privasi (Tekan P)"
			>
				<Icon name={privacyMode ? 'visibility_off' : 'visibility'} size={18} />
				<span class="text-[11px] font-medium">{privacyMode ? 'Privasi Aktif' : 'Privasi'}</span>
			</button>

			<!-- Theme Toggle -->
			<button
				type="button"
				onclick={ontoggletheme}
				class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#17171C] text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
				title="Ganti Tema"
			>
				<Icon name={isDarkMode ? 'light_mode' : 'dark_mode'} size={18} />
			</button>

			<!-- Quick Add Transaction Primary Button -->
			<Button
				variant="primary"
				onclick={onopenquickadd}
				className="gap-1.5 font-semibold text-xs py-2 px-3 shadow-xs"
			>
				<Icon name="add" size={16} />
				<span>Tambah Transaksi</span>
			</Button>
		</div>

		<!-- Mobile Right Controls (with Hamburger Button) -->
		<div class="flex items-center gap-2 md:hidden">
			<!-- Privacy Toggle Icon -->
			<button
				type="button"
				onclick={ontoggleprivacy}
				class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#17171C] text-[#8E8B96] transition-colors hover:text-[#F2F0EA]"
				title="Mode Privasi (P)"
			>
				<Icon name={privacyMode ? 'visibility_off' : 'visibility'} size={18} />
			</button>

			<!-- Theme Toggle Icon -->
			<button
				type="button"
				onclick={ontoggletheme}
				class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#17171C] text-[#8E8B96] transition-colors hover:text-[#F2F0EA]"
				title="Ganti Tema"
			>
				<Icon name={isDarkMode ? 'light_mode' : 'dark_mode'} size={18} />
			</button>

			<!-- Quick Add Icon Button -->
			<button
				type="button"
				onclick={onopenquickadd}
				class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#C9A96A] font-bold text-[#14110A] shadow-xs transition-colors hover:bg-[#DFC18A]"
				title="Tambah Transaksi"
			>
				<Icon name="add" size={18} />
			</button>

			<!-- Hamburger Button (modeled strictly after voter) -->
			<button
				type="button"
				onclick={() => (isMobileDrawerOpen = !isMobileDrawerOpen)}
				class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#17171C] text-[#F2F0EA] shadow-xs transition-all hover:bg-white/5"
				aria-label="Buka Menu Mobile"
				aria-expanded={isMobileDrawerOpen}
			>
				<Icon name={isMobileDrawerOpen ? 'close' : 'menu'} size={20} />
			</button>
		</div>
	</div>
</header>

<!-- Mobile Full Sidebar Drawer (Sliding in from the left matching voter pattern) -->
{#if isMobileDrawerOpen}
	<!-- Dimmed Backdrop Overlay -->
	<div
		class="animate-in fade-in fixed inset-0 z-50 bg-black/75 backdrop-blur-xs transition-opacity duration-200 md:hidden"
		onclick={closeMobileDrawer}
		role="button"
		tabindex="0"
		onkeydown={(event) => event.key === 'Enter' && closeMobileDrawer()}
		aria-label="Tutup menu navigasi"
	></div>

	<!-- Mobile Sidebar Drawer -->
	<aside
		class="animate-in slide-in-from-left fixed top-0 bottom-0 left-0 z-50 flex max-h-[100dvh] w-full flex-col justify-between overflow-hidden border-r border-white/10 bg-[#101014] p-4 shadow-2xl duration-200 sm:w-80 md:hidden"
	>
		<!-- Drawer Header with Logo and Close Button (shrink-0) -->
		<div class="mb-1 flex shrink-0 items-center justify-between border-b border-white/10 pb-3">
			<div class="flex items-center gap-2.5">
				<div
					class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] font-display text-lg font-bold text-[#14110A] shadow-xs"
				>
					₹
				</div>
				<div class="flex flex-col items-start justify-center">
					<span class="font-display text-base leading-none font-semibold text-[#F2F0EA]">
						UangKu
					</span>
					<span class="mt-0.5 text-[9px] leading-tight tracking-widest text-[#8E8B96] uppercase">
						Wealth Management
					</span>
				</div>
			</div>

			<button
				type="button"
				onclick={closeMobileDrawer}
				class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
				aria-label="Tutup menu"
			>
				<Icon name="close" size={20} />
			</button>
		</div>

		<!-- Scrollable Navigation Section -->
		<div class="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain py-1 pr-1">
			<div class="shrink-0 px-3 py-1 text-[10px] font-bold tracking-wider text-[#5E5B66] uppercase">
				Menu Navigasi
			</div>

			{#each navigationMenuItems as item (item.href)}
				{@const isActive =
					currentPath === item.href ||
					(item.href !== '/dashboard' && currentPath.startsWith(item.href))}
				<a
					href={item.href}
					onclick={closeMobileDrawer}
					class="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-all duration-150 {isActive
						? 'border-l-2 border-[#C9A96A] bg-[#C9A96A]/15 font-semibold text-[#DFC18A]'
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

		<!-- Bottom Section: Quick Add, User Card & Clear Logout Button -->
		<div class="mt-auto shrink-0 space-y-2.5 border-t border-white/10 pt-3">
			<Button
				variant="primary"
				onclick={() => {
					closeMobileDrawer();
					onopenquickadd();
				}}
				className="w-full justify-center py-2.5 text-xs font-semibold gap-1.5"
			>
				<Icon name="add" size={16} />
				<span>Tambah Transaksi</span>
			</Button>

			<a
				href="/profile"
				onclick={closeMobileDrawer}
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

			<!-- Logout Button -->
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
{/if}
