import { describe, it, expect } from 'vitest';
import { computeVisibleWindow, getColumnCount } from '../../src/lib/virtualization';

describe('virtualization', () => {
	it('computes responsive column count matching Tailwind breakpoints', () => {
		expect(getColumnCount(390)).toBe(1);
		expect(getColumnCount(640)).toBe(2);
		expect(getColumnCount(1024)).toBe(3);
	});

	it('returns empty window when totalItems is 0', () => {
		expect(
			computeVisibleWindow({
				totalItems: 0,
				scrollY: 0,
				viewportHeight: 800,
				viewportWidth: 390,
				containerTop: 100,
				rowHeight: 340,
			}),
		).toEqual({
			columns: 1,
			startIndex: 0,
			endIndex: 0,
			paddingTop: 0,
			paddingBottom: 0,
		});
	});

	it('slices visible items with overscan and spacer padding as the user scrolls', () => {
		const windowAtTop = computeVisibleWindow({
			totalItems: 30,
			scrollY: 0,
			viewportHeight: 700,
			viewportWidth: 390,
			containerTop: 120,
			rowHeight: 340,
			rowGap: 16,
			overscanRows: 1,
		});

		expect(windowAtTop.columns).toBe(1);
		expect(windowAtTop.startIndex).toBe(0);
		expect(windowAtTop.endIndex).toBe(3);
		expect(windowAtTop.paddingTop).toBe(0);
		expect(windowAtTop.paddingBottom).toBeGreaterThan(0);

		const windowScrolled = computeVisibleWindow({
			totalItems: 30,
			scrollY: 1600,
			viewportHeight: 700,
			viewportWidth: 700,
			containerTop: 120,
			rowHeight: 340,
			rowGap: 16,
			overscanRows: 1,
		});

		expect(windowScrolled.columns).toBe(2);
		expect(windowScrolled.startIndex).toBeGreaterThan(0);
		expect(windowScrolled.endIndex).toBeLessThan(30);
		expect(windowScrolled.paddingTop).toBeGreaterThan(0);
		expect(windowScrolled.paddingBottom).toBeGreaterThan(0);
	});

	it('clamps startIndex below totalItems when list shrinks while scrolled down', () => {
		const shrunk = computeVisibleWindow({
			totalItems: 2,
			scrollY: 3000,
			viewportHeight: 800,
			viewportWidth: 390,
			containerTop: 120,
			rowHeight: 340,
			rowGap: 16,
			overscanRows: 2,
		});

		expect(shrunk.startIndex).toBe(0);
		expect(shrunk.endIndex).toBe(2);
		expect(shrunk.paddingTop).toBe(0);
	});
});
