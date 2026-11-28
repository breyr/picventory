import { describe, it, expect, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import {
	notificationStore,
	selectedFilterTagsStore,
	selectedNewItemTagsStore,
} from '../../src/lib/customStores';

describe('customStores', () => {
	beforeEach(() => {
		notificationStore.set(null);
		selectedFilterTagsStore.set([]);
		selectedNewItemTagsStore.set([]);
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
});
