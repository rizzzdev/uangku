import { writable } from 'svelte/store';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
	id: string;
	type: ToastType;
	message: string;
	title?: string;
	duration?: number;
}

const internalStore = writable<ToastItem[]>([]);

class ToastManager {
	subscribe = internalStore.subscribe;

	get items(): ToastItem[] {
		let currentItems: ToastItem[] = [];
		const unsubscribe = internalStore.subscribe((items) => {
			currentItems = items;
		});
		unsubscribe();
		return currentItems;
	}

	trigger(toastParameters: Omit<ToastItem, 'id'> & { id?: string }): string {
		const generatedId =
			toastParameters.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
		const displayDuration = toastParameters.duration ?? 4000;
		const createdToast: ToastItem = {
			...toastParameters,
			id: generatedId,
			duration: displayDuration
		};

		internalStore.update((existingItems) => [...existingItems, createdToast]);

		if (displayDuration > 0) {
			setTimeout(() => {
				this.remove(generatedId);
			}, displayDuration);
		}

		return generatedId;
	}

	success(messageText: string, titleText?: string, displayDuration?: number): string {
		return this.trigger({
			type: 'success',
			message: messageText,
			title: titleText,
			duration: displayDuration
		});
	}

	error(messageText: string, titleText?: string, displayDuration?: number): string {
		return this.trigger({
			type: 'error',
			message: messageText,
			title: titleText,
			duration: displayDuration
		});
	}

	warning(messageText: string, titleText?: string, displayDuration?: number): string {
		return this.trigger({
			type: 'warning',
			message: messageText,
			title: titleText,
			duration: displayDuration
		});
	}

	info(messageText: string, titleText?: string, displayDuration?: number): string {
		return this.trigger({
			type: 'info',
			message: messageText,
			title: titleText,
			duration: displayDuration
		});
	}

	remove(toastId: string): void {
		internalStore.update((existingItems) => existingItems.filter((item) => item.id !== toastId));
	}

	clear(): void {
		internalStore.set([]);
	}
}

export const toast = new ToastManager();
