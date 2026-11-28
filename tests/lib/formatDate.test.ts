import { describe, it, expect } from 'vitest';
import { formatTimestamp } from '../../src/lib/formatDate';

describe('formatTimestamp', () => {
	it('returns empty string for null, undefined, or invalid dates', () => {
		expect(formatTimestamp(null)).toBe('');
		expect(formatTimestamp(undefined)).toBe('');
		expect(formatTimestamp(Number.NaN)).toBe('');
	});

	it('formats epoch numbers, Date instances, and Firestore-like Timestamp objects', () => {
		const sample = new Date('2026-11-28T16:30:00Z');
		const fromDate = formatTimestamp(sample);
		const fromNumber = formatTimestamp(sample.getTime());
		const fromFirestore = formatTimestamp({ toDate: () => sample });

		expect(fromDate.length).toBeGreaterThan(0);
		expect(fromNumber).toBe(fromDate);
		expect(fromFirestore).toBe(fromDate);
	});
});
