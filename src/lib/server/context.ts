import { AsyncLocalStorage } from 'node:async_hooks';

export interface UserContextPayload {
	userId: string;
}

export const userContextStorage = new AsyncLocalStorage<UserContextPayload>();

export function getCurrentUserId(): string | null {
	const currentStore = userContextStorage.getStore();
	return currentStore ? currentStore.userId : null;
}
