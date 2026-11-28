import type { ItemSortOrder, UserItem } from '$lib/customtypes';
import type { TimestampInput } from '$lib/formatDate';

function toEpochMs(value: TimestampInput): number {
	if (value == null) return 0;
	if (typeof value === 'number') return value;
	if (value instanceof Date) return value.getTime();
	if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
		return value.toDate().getTime();
	}
	return 0;
}

/**
 * Returns a sorted copy of items by either newest first (`updatedAt`/`createdAt`) or A–Z name.
 */
export function sortItems<T extends { id: string; data: UserItem }>(
	items: T[],
	order: ItemSortOrder,
): T[] {
	const copy = [...items];
	if (order === 'alphabetical') {
		return copy.sort((a, b) =>
			a.data.name.localeCompare(b.data.name, undefined, { sensitivity: 'base' }),
		);
	}
	return copy.sort((a, b) => {
		const bTime = toEpochMs(b.data.updatedAt) || toEpochMs(b.data.createdAt);
		const aTime = toEpochMs(a.data.updatedAt) || toEpochMs(a.data.createdAt);
		return bTime - aTime;
	});
}
