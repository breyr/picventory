import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { get } from 'svelte/store';
import {
	itemSearchTermStore,
	notificationStore,
	selectedFilterTagsStore,
	selectedNewItemTagsStore,
} from '../../src/lib/customStores';

describe('customStores', () => {
	beforeEach(() => {
		notificationStore.set(null);
		selectedFilterTagsStore.set([]);
		itemSearchTermStore.set('');
		selectedNewItemTagsStore.set([]);
	});

	afterEach(() => {
		delete (globalThis as Record<string, unknown>).sessionStorage;
	});

	it('notificationStore initializes to null and updates values', () => {
		expect(get(notificationStore)).toBeNull();
		notificationStore.set('item saved');
		expect(get(notificationStore)).toBe('item saved');
	});

	it('selectedFilterTagsStore and selectedNewItemTagsStore maintain independent tag arrays', () => {
		selectedFilterTagsStore.set(['candles']);
		selectedNewItemTagsStore.set(['lotions', 'soaps']);

		expect(get(selectedFilterTagsStore)).toEqual(['candles']);
		expect(get(selectedNewItemTagsStore)).toEqual(['lotions', 'soaps']);
	});

	it('persists selectedFilterTagsStore and itemSearchTermStore to sessionStorage when available', () => {
		const backing = new Map<string, string>();
		(globalThis as Record<string, unknown>).sessionStorage = {
			getItem: (key: string) => backing.get(key) ?? null,
			setItem: (key: string, value: string) => backing.set(key, value),
			removeItem: (key: string) => backing.delete(key),
		};

		selectedFilterTagsStore.set(['kitchen', 'glass']);
		itemSearchTermStore.set('mug');

		expect(backing.get('picventory-filter-tags')).toBe('["kitchen","glass"]');
		expect(backing.get('picventory-search-term')).toBe('"mug"');
	});
});
