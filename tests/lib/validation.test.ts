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

	it('rejects whitespace-only item names and allows any non-empty name', () => {
		expect(isValidItemName('')).toBe(false);
		expect(isValidItemName('   ')).toBe(false);
		expect(isValidItemName('A')).toBe(true);
		expect(isValidItemName(' abc ')).toBe(true);
		expect(isValidItemName("Mom's #1 Vase (2024) - Blue!")).toBe(true);
		expect(isValidItemName('a'.repeat(100))).toBe(true);
	});

	it('allows any description including empty, short, long, and special characters', () => {
		expect(isValidItemDescription('')).toBe(true);
		expect(isValidItemDescription('   ')).toBe(true);
		expect(isValidItemDescription('ab')).toBe(true);
		expect(isValidItemDescription("Mint scent — 100% soy (on top shelf)!")).toBe(true);
		expect(isValidItemDescription('a'.repeat(200))).toBe(true);
	});
});
