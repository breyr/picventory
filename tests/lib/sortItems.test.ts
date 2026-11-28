import { describe, it, expect } from 'vitest';
import type { UserItem } from '../../src/lib/customtypes';
import { sortItems } from '../../src/lib/sortItems';

function makeItem(id: string, name: string, updatedAt: number): { id: string; data: UserItem } {
	return {
		id,
		data: {
			id,
			name,
			description: '',
			photoURL: '',
			tags: [],
			uid: 'u1',
			createdAt: updatedAt,
			updatedAt,
		},
	};
}

describe('sortItems', () => {
	const items = [
		makeItem('1', 'Zebra', 1000),
		makeItem('2', 'apple', 3000),
		makeItem('3', 'Banana', 2000),
	];

	it('sorts newest first by updatedAt descending', () => {
		expect(sortItems(items, 'newest').map((i) => i.id)).toEqual(['2', '3', '1']);
	});

	it('sorts alphabetically case-insensitively by name', () => {
		expect(sortItems(items, 'alphabetical').map((i) => i.id)).toEqual(['2', '3', '1']);
	});
});
