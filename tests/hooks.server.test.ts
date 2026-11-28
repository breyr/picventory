import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';

const { verifySessionCookie } = vi.hoisted(() => ({
	verifySessionCookie: vi.fn(),
}));

vi.mock('$lib/server/admin', () => ({
	adminAuth: {
		verifySessionCookie,
	},
}));

import { handle } from '../src/hooks.server';

function makeEvent(sessionCookie?: string) {
	return {
		cookies: {
			get: vi.fn((name: string) => (name === '__session' ? sessionCookie : undefined)),
		},
		locals: {
			userID: null as string | null,
		},
	} as unknown as RequestEvent;
}

describe('hooks.server handle', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('sets locals.userID when session cookie is valid', async () => {
		verifySessionCookie.mockResolvedValue({ uid: 'user-123' });
		const event = makeEvent('valid-cookie');
		const expectedResponse = new Response('ok');
		const resolve = vi.fn().mockResolvedValue(expectedResponse);

		const response = await handle({ event, resolve });

		expect(verifySessionCookie).toHaveBeenCalledWith('valid-cookie', true);
		expect(event.locals.userID).toBe('user-123');
		expect(resolve).toHaveBeenCalledWith(event);
		expect(response).toBe(expectedResponse);
		expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(response.headers.get('X-Frame-Options')).toBe('DENY');
		expect(response.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
		expect(response.headers.get('Content-Security-Policy')).toContain("default-src 'self'");
	});

	it('sets locals.userID to null without verifying when cookie is missing', async () => {
		const event = makeEvent(undefined);
		const expectedResponse = new Response('ok');
		const resolve = vi.fn().mockResolvedValue(expectedResponse);

		const response = await handle({ event, resolve });

		expect(verifySessionCookie).not.toHaveBeenCalled();
		expect(event.locals.userID).toBeNull();
		expect(resolve).toHaveBeenCalledWith(event);
		expect(response).toBe(expectedResponse);
	});

	it('sets locals.userID to null when session verification fails', async () => {
		verifySessionCookie.mockRejectedValue(new Error('invalid cookie'));
		const event = makeEvent('bad-cookie');
		const expectedResponse = new Response('ok');
		const resolve = vi.fn().mockResolvedValue(expectedResponse);

		const response = await handle({ event, resolve });

		expect(event.locals.userID).toBeNull();
		expect(resolve).toHaveBeenCalledWith(event);
		expect(response).toBe(expectedResponse);
	});
});
