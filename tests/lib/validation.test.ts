import { describe, it, expect } from 'vitest';
import {
	isValidItemDescription,
	isValidItemName,
	isValidSlugName,
} from '../../src/lib/validation';

describe('validation helpers', () => {
	it('validates slug names (3-16 chars, no leading/trailing/consecutive dots or underscores)', () => {
		expect(isValidSlugName('abc')).toBe(true);
		expect(isValidSlugName('a123456789012345')).toBe(true);
		expect(isValidSlugName('user.name_1')).toBe(true);
		expect(isValidSlugName('ab')).toBe(false);
		expect(isValidSlugName('a1234567890123456')).toBe(false);
		expect(isValidSlugName('.abc')).toBe(false);
		expect(isValidSlugName('abc_')).toBe(false);
		expect(isValidSlugName('ab..c')).toBe(false);
	});

	it('rejects whitespace-only item names and allows valid 3-50 char names', () => {
		expect(isValidItemName('   ')).toBe(false);
		expect(isValidItemName(' abc')).toBe(false);
		expect(isValidItemName('abc ')).toBe(false);
		expect(isValidItemName('Bath Candle')).toBe(true);
		expect(isValidItemName('a'.repeat(50))).toBe(true);
		expect(isValidItemName('a'.repeat(51))).toBe(false);
	});

	it('allows empty optional description and validates non-empty descriptions', () => {
		expect(isValidItemDescription('')).toBe(true);
		expect(isValidItemDescription('   ')).toBe(false);
		expect(isValidItemDescription('ab')).toBe(false);
		expect(isValidItemDescription('Mint scent')).toBe(true);
	});
});
