import { describe, it, expect, vi, beforeEach } from 'vitest';

const { getMock } = vi.hoisted(() => ({
	getMock: vi.fn(),
}));

vi.mock('$lib/server/admin', () => ({
	adminDB: {
		collection: vi.fn(() => ({
			doc: vi.fn(() => ({
				get: getMock,
			})),
		})),
	},
}));

import { load } from '../../../src/routes/[username]/+layout.server';

describe('/[username] +layout.server load', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns username null when locals.userID is not set', async () => {
		const result = await load({
			locals: { userID: null },
			params: { username: 'alice' },
		} as unknown as Parameters<typeof load>[0]);

		expect(result).toEqual({ username: null });
		expect(getMock).not.toHaveBeenCalled();
	});

	it('returns username when params.username matches authenticated user', async () => {
		getMock.mockResolvedValue({
			exists: true,
			data: () => ({ username: 'alice', tags: ['candles'], registrationComplete: true }),
		});

		const result = await load({
			locals: { userID: 'uid-1' },
			params: { username: 'alice' },
		} as unknown as Parameters<typeof load>[0]);

		expect(result).toEqual({ username: 'alice' });
	});

	it('throws 403 when params.username does not match authenticated user', async () => {
		getMock.mockResolvedValue({
			exists: true,
			data: () => ({ username: 'alice', tags: ['candles'], registrationComplete: true }),
		});

		await expect(
			load({
				locals: { userID: 'uid-1' },
				params: { username: 'bob' },
			} as unknown as Parameters<typeof load>[0]),
		).rejects.toMatchObject({ status: 403 });
	});
});
