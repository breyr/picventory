import { describe, it, expect, vi, beforeEach } from 'vitest';

const { docGet, batchUpdate, batchCommit, batch, whereMock, itemsGet, queryChain, collection } =
	vi.hoisted(() => {
		const docGet = vi.fn();
		const itemsGet = vi.fn();
		const batchUpdate = vi.fn();
		const batchCommit = vi.fn();
		const batch = vi.fn(() => ({ update: batchUpdate, commit: batchCommit }));
		const whereMock = vi.fn();
		const userDocRef = { path: 'users/uid-1', get: docGet };
		const collectionDoc = vi.fn(() => userDocRef);
		const queryChain = { where: whereMock, get: itemsGet };
		whereMock.mockReturnValue(queryChain);
		const collection = vi.fn((name: string) =>
			name === 'users' ? { doc: collectionDoc } : queryChain,
		);
		return {
			docGet,
			batchUpdate,
			batchCommit,
			batch,
			whereMock,
			itemsGet,
			queryChain,
			collection,
		};
	});

vi.mock('$lib/server/admin', () => ({
	adminDB: {
		collection,
		batch,
	},
}));

import { actions } from '../../../../src/routes/[username]/tags/+page.server';

function makeActionEvent(options: { uid: string | null; usernameParam: string; tagName: string }) {
	const formData = new FormData();
	formData.set('tagName', options.tagName);

	return {
		locals: { userID: options.uid },
		params: { username: options.usernameParam },
		request: new Request('http://localhost/tags', {
			method: 'POST',
			body: formData,
		}),
	} as unknown as Parameters<NonNullable<typeof actions.default>>[0];
}

describe('[username]/tags/+page.server actions', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		whereMock.mockReturnValue(queryChain);
	});

	it('throws 401 when locals.userID is null', async () => {
		const event = makeActionEvent({
			uid: null,
			usernameParam: 'alice',
			tagName: 'candles',
		});

		await expect(actions.default(event)).rejects.toMatchObject({ status: 401 });
	});

	it('removes the requested tag from user and matching items when authorized', async () => {
		docGet.mockResolvedValue({
			exists: true,
			data: () => ({
				username: 'alice',
				tags: ['candles', 'lotions'],
				registrationComplete: true,
			}),
		});
		const itemDocRef = { path: 'items/item-1' };
		itemsGet.mockResolvedValue({
			docs: [{ ref: itemDocRef }],
		});
		batchCommit.mockResolvedValue(undefined);

		const event = makeActionEvent({
			uid: 'uid-1',
			usernameParam: 'alice',
			tagName: 'candles',
		});

		const result = await actions.default(event);

		expect(result).toEqual({ deletedTag: 'candles' });
		expect(batchUpdate).toHaveBeenCalledWith(
			expect.objectContaining({ path: 'users/uid-1' }),
			{ tags: ['lotions'] },
		);
		expect(batchUpdate).toHaveBeenCalledWith(itemDocRef, {
			tags: expect.anything(),
		});
		expect(batchCommit).toHaveBeenCalledTimes(1);
	});

	it('returns 403 fail when trying to delete the last remaining tag', async () => {
		docGet.mockResolvedValue({
			exists: true,
			data: () => ({
				username: 'alice',
				tags: ['candles'],
				registrationComplete: true,
			}),
		});

		const event = makeActionEvent({
			uid: 'uid-1',
			usernameParam: 'alice',
			tagName: 'candles',
		});

		const result = await actions.default(event);

		expect(result).toMatchObject({
			status: 403,
			data: { message: 'Accounts need at least one tag' },
		});
		expect(batchCommit).not.toHaveBeenCalled();
	});

	it('throws 401 when params.username does not match the user document even if user has 1 tag', async () => {
		docGet.mockResolvedValue({
			exists: true,
			data: () => ({
				username: 'alice',
				tags: ['candles'],
				registrationComplete: true,
			}),
		});

		const event = makeActionEvent({
			uid: 'uid-1',
			usernameParam: 'bob',
			tagName: 'candles',
		});

		await expect(actions.default(event)).rejects.toMatchObject({
			status: 401,
		});
		expect(batchCommit).not.toHaveBeenCalled();
	});

	it('chunks batch commits when updating more than 500 documents', async () => {
		docGet.mockResolvedValue({
			exists: true,
			data: () => ({
				username: 'alice',
				tags: ['candles', 'lotions'],
				registrationComplete: true,
			}),
		});
		const manyDocs = Array.from({ length: 500 }, (_, i) => ({
			ref: { path: `items/item-${i}` },
		}));
		itemsGet.mockResolvedValue({ docs: manyDocs });
		batchCommit.mockResolvedValue(undefined);

		const event = makeActionEvent({
			uid: 'uid-1',
			usernameParam: 'alice',
			tagName: 'candles',
		});

		const result = await actions.default(event);

		expect(result).toEqual({ deletedTag: 'candles' });
		expect(batchUpdate).toHaveBeenCalledTimes(501);
		expect(batchCommit).toHaveBeenCalledTimes(2);
	});
});
