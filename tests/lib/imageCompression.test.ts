import { describe, it, expect } from 'vitest';
import { computeTargetDimensions } from '../../src/lib/imageCompression';

describe('imageCompression', () => {
	it('keeps dimensions unchanged when already within maxDimension', () => {
		expect(computeTargetDimensions(800, 600, 1200)).toEqual({ width: 800, height: 600 });
	});

	it('scales landscape and portrait dimensions down preserving aspect ratio', () => {
		expect(computeTargetDimensions(4000, 3000, 1200)).toEqual({ width: 1200, height: 900 });
		expect(computeTargetDimensions(3000, 4000, 1200)).toEqual({ width: 900, height: 1200 });
	});
});
