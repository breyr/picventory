import { writable, type Updater, type Writable } from "svelte/store";

const FILTER_TAGS_STORAGE_KEY = "picventory-filter-tags";
const SEARCH_TERM_STORAGE_KEY = "picventory-search-term";

function readStorage<T>(key: string, fallback: T, validate: (parsed: unknown) => parsed is T): T {
	try {
		const raw = globalThis.sessionStorage?.getItem(key);
		if (!raw) return fallback;
		const parsed: unknown = JSON.parse(raw);
		return validate(parsed) ? parsed : fallback;
	} catch {
		return fallback;
	}
}

function writeStorage(key: string, value: unknown): void {
	try {
		globalThis.sessionStorage?.setItem(key, JSON.stringify(value));
	} catch {
		// Ignore storage errors in restricted browsing modes
	}
}

function createPersistedStore<T>(key: string, fallback: T, validate: (parsed: unknown) => parsed is T): Writable<T> {
	const store = writable<T>(readStorage(key, fallback, validate));

	return {
		subscribe: store.subscribe,
		set(value: T) {
			writeStorage(key, value);
			store.set(value);
		},
		update(updater: Updater<T>) {
			store.update((current) => {
				const next = updater(current);
				writeStorage(key, next);
				return next;
			});
		},
	};
}

function isStringArray(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isString(value: unknown): value is string {
	return typeof value === "string";
}

export const notificationStore = writable<string | null>(null);
export const selectedFilterTagsStore = createPersistedStore<string[]>(FILTER_TAGS_STORAGE_KEY, [], isStringArray);
export const itemSearchTermStore = createPersistedStore<string>(SEARCH_TERM_STORAGE_KEY, "", isString);
export const selectedNewItemTagsStore = writable<string[]>([]);