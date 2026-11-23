<script lang="ts">
	import { Icon } from '../atoms';
	import type { NavigationMenuItem } from './navigation.types';

	interface HamburgerDrawerProperties {
		isOpen: boolean;
		activeRoutePath: string;
		navigationMenuItems: NavigationMenuItem[];
		username?: string;
		fullName?: string;
		onclose: () => void;
	}

	const {
		isOpen,
		activeRoutePath,
		navigationMenuItems,
		username = 'demo',
		fullName = 'Demo User',
		onclose
	}: HamburgerDrawerProperties = $props();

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

	function handleBackdropClick(event: MouseEvent): void {
		if (event.target === event.currentTarget) {
			onclose();
		}
	}

	function handleKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape' && isOpen) {
			onclose();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
	<!-- Backdrop -->
	<div
		role="presentation"
		onclick={handleBackdropClick}
		class="animate-in fade-in fixed inset-0 z-50 bg-black/75 backdrop-blur-sm transition-opacity duration-200 md:hidden"
	>
		<!-- Slide-over panel -->
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Menu Navigasi Mobile"
			class="animate-in slide-in-from-left fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col justify-between border-r border-white/10 bg-[#101014] p-5 shadow-2xl transition-transform duration-250"
		>
			<!-- Top Brand & Close Button -->
			<div>
				<div class="flex items-center justify-between border-b border-white/[0.07] pb-5">
					<div class="flex items-center gap-3">
						<div
							class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C9A96A] font-display text-xl font-semibold text-[#14110A]"
						>
							₹
						</div>
						<div>
							<div class="font-display text-lg font-semibold tracking-tight text-[#F2F0EA]">
								UangKu
							</div>
							<div class="text-[10px] tracking-widest text-[#5E5B66] uppercase">
								Wealth Management
							</div>
						</div>
					</div>
					<button
						type="button"
						onclick={onclose}
						class="flex h-8 w-8 items-center justify-center rounded-lg text-[#8E8B96] transition-colors hover:bg-white/5 hover:text-[#F2F0EA]"
						title="Tutup Menu"
					>
						<Icon name="close" size={20} />
					</button>
				</div>

				<!-- Navigation Links -->
				<nav class="mt-5 space-y-1">
					{#each navigationMenuItems as menuItem (menuItem.href)}
						{@const isSelected = activeRoutePath.startsWith(menuItem.href)}
						<a
							href={menuItem.href}
							onclick={onclose}
							class="flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors {isSelected
								? 'border-l-2 border-[#C9A96A] bg-[#C9A96A]/15 font-semibold text-[#DFC18A]'
								: 'text-[#8E8B96] hover:bg-white/5 hover:text-[#F2F0EA]'}"
						>
							<Icon name={menuItem.icon} size={20} className={isSelected ? 'text-[#C9A96A]' : ''} />
							<span>{menuItem.label}</span>
						</a>
					{/each}
				</nav>
			</div>

			<!-- Footer User Profile & Logout -->
			<div class="border-t border-white/[0.07] pt-4">
				<div class="mb-3 flex items-center gap-3">
					<div
						class="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-[#C9A96A] to-[#DFC18A] text-sm font-bold text-[#14110A] select-none"
					>
						{getInitials(fullName || username)}
					</div>
					<div class="min-w-0 flex-1">
						<div class="truncate text-sm font-semibold text-[#F2F0EA]">{fullName || username}</div>
						<div class="text-xs text-[#8E8B96]">{username}</div>
					</div>
				</div>

				<form method="POST" action="/auth/logout">
					<button
						type="submit"
						class="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/20"
					>
						<Icon name="logout" size={16} />
						<span>Keluar Akun</span>
					</button>
				</form>
			</div>
		</div>
	</div>
{/if}
