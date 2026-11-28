import { describe, it, expect, vi, beforeEach } from 'vitest';

const { verifyIdToken, createSessionCookie } = vi.hoisted(() => ({
	verifyIdToken: vi.fn(),
	createSessionCookie: vi.fn(),
}));

vi.mock('$lib/server/admin', () => ({
	adminAuth: {
		verifyIdToken,
		createSessionCookie,
	},
}));

import { POST, DELETE } from '../../../../src/routes/api/signin/+server';

describe('/api/signin', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('POST sets __session cookie and returns signedIn for a recent sign-in', async () => {
		const nowSeconds = Math.floor(Date.now() / 1000);
		verifyIdToken.mockResolvedValue({ auth_time: nowSeconds - 30 });
		createSessionCookie.mockResolvedValue('session-cookie-value');

		const cookies = {
			set: vi.fn(),
			delete: vi.fn(),
		};
		const request = new Request('http://localhost/api/signin', {
			method: 'POST',
			body: JSON.stringify({ idToken: 'token-abc' }),
			headers: { 'Content-Type': 'application/json' },
		});

		const response = await POST({ request, cookies } as unknown as Parameters<typeof POST>[0]);
		const body = await response.json();

		expect(verifyIdToken).toHaveBeenCalledWith('token-abc');
		expect(createSessionCookie).toHaveBeenCalledWith('token-abc', {
			expiresIn: 60 * 60 * 24 * 7 * 1000,
		});
		expect(cookies.set).toHaveBeenCalledWith('__session', 'session-cookie-value', {
			maxAge: 60 * 60 * 24 * 7,
			httpOnly: true,
			secure: true,
			sameSite: 'lax',
			path: '/',
		});
		expect(body).toEqual({ status: 'signedIn' });
	});

	it('POST throws 400 when idToken is missing or invalid JSON', async () => {
		const cookies = { set: vi.fn() };
		const missingTokenReq = new Request('http://localhost/api/signin', {
			method: 'POST',
			body: JSON.stringify({ idToken: '' }),
		});

		await expect(
			POST({ request: missingTokenReq, cookies } as unknown as Parameters<typeof POST>[0]),
		).rejects.toMatchObject({ status: 400 });

		const badJsonReq = new Request('http://localhost/api/signin', {
			method: 'POST',
			body: 'not-json',
		});

		await expect(
			POST({ request: badJsonReq, cookies } as unknown as Parameters<typeof POST>[0]),
		).rejects.toMatchObject({ status: 400 });
		expect(verifyIdToken).not.toHaveBeenCalled();
	});

	it('POST throws 401 when verifyIdToken rejects', async () => {
		verifyIdToken.mockRejectedValue(new Error('invalid token'));
		const cookies = { set: vi.fn() };
		const request = new Request('http://localhost/api/signin', {
			method: 'POST',
			body: JSON.stringify({ idToken: 'bad-token' }),
		});

		await expect(
			POST({ request, cookies } as unknown as Parameters<typeof POST>[0]),
		).rejects.toMatchObject({ status: 401 });
		expect(cookies.set).not.toHaveBeenCalled();
	});

	it('POST throws 401 when auth_time is older than 5 minutes', async () => {
		const nowSeconds = Math.floor(Date.now() / 1000);
		verifyIdToken.mockResolvedValue({ auth_time: nowSeconds - 10 * 60 });

		const cookies = { set: vi.fn() };
		const request = new Request('http://localhost/api/signin', {
			method: 'POST',
			body: JSON.stringify({ idToken: 'stale-token' }),
		});

		await expect(
			POST({ request, cookies } as unknown as Parameters<typeof POST>[0]),
		).rejects.toMatchObject({
			status: 401,
		});
		expect(cookies.set).not.toHaveBeenCalled();
	});

	it('DELETE clears __session cookie and returns signedOut', async () => {
		const cookies = { delete: vi.fn() };
		const response = await DELETE({ cookies } as unknown as Parameters<typeof DELETE>[0]);
		const body = await response.json();

		expect(cookies.delete).toHaveBeenCalledWith('__session', { path: '/' });
		expect(body).toEqual({ status: 'signedOut' });
	});
});
