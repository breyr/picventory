import { adminAuth } from '$lib/server/admin';
import { error, isHttpError, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

const SESSION_DURATION_MS = 60 * 60 * 24 * 7 * 1000; // 7 days in ms
const SESSION_MAX_AGE_SEC = Math.floor(SESSION_DURATION_MS / 1000);
const RECENT_AUTH_WINDOW_SEC = 5 * 60;

export const POST: RequestHandler = async ({ request, cookies }) => {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        throw error(400, 'Invalid request body');
    }

    const idToken =
        typeof body === 'object' && body !== null && 'idToken' in body
            ? (body as { idToken: unknown }).idToken
            : undefined;

    if (typeof idToken !== 'string' || idToken.trim().length === 0) {
        throw error(400, 'Missing ID token');
    }

    try {
        const decodedIdToken = await adminAuth.verifyIdToken(idToken);
        if (Date.now() / 1000 - decodedIdToken.auth_time >= RECENT_AUTH_WINDOW_SEC) {
            throw error(401, 'Recent sign in required!');
        }

        const cookie = await adminAuth.createSessionCookie(idToken, {
            expiresIn: SESSION_DURATION_MS,
        });
        cookies.set('__session', cookie, {
            maxAge: SESSION_MAX_AGE_SEC,
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
            path: '/',
        });
        return json({ status: 'signedIn' });
    } catch (err) {
        if (isHttpError(err)) {
            throw err;
        }
        throw error(401, 'Invalid or expired ID token');
    }
};

export const DELETE: RequestHandler = async ({ cookies }) => {
    cookies.delete('__session', { path: '/' });
    return json({ status: 'signedOut' });
}