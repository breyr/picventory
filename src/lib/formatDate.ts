export type TimestampInput = Date | number | { toDate: () => Date } | null | undefined;

/**
 * Formats a Date, epoch millisecond number, or Firestore Timestamp into a short readable string.
 */
export function formatTimestamp(value: TimestampInput, includeTime = true): string {
	if (value == null) return '';

	let date: Date;
	if (value instanceof Date) {
		date = value;
	} else if (typeof value === 'number') {
		date = new Date(value);
	} else if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
		date = value.toDate();
	} else {
		return '';
	}

	if (Number.isNaN(date.getTime())) return '';

	return new Intl.DateTimeFormat(undefined, includeTime
		? { dateStyle: 'medium', timeStyle: 'short' }
		: { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}
