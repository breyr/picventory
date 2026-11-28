import { adminAuth } from "$lib/server/admin";
import type { Handle } from "@sveltejs/kit/hooks";

const CONTENT_SECURITY_POLICY = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob: https://firebasestorage.googleapis.com https://*.googleusercontent.com http://localhost:* http://127.0.0.1:*",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com wss://*.firebaseio.com http://localhost:* http://127.0.0.1:*",
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com http://localhost:* http://127.0.0.1:*",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
};

export const handle = (async ({ event, resolve }) => {
    const sessionCookie = event.cookies.get("__session");
    if (!sessionCookie) {
        event.locals.userID = null;
    } else {
        try {
            const decodedClaims = await adminAuth.verifySessionCookie(sessionCookie, true);
            event.locals.userID = decodedClaims.uid;
        } catch {
            event.locals.userID = null;
        }
    }

    const response = await resolve(event);
    for (const [header, value] of Object.entries(SECURITY_HEADERS)) {
        response.headers.set(header, value);
    }
    return response;
}) satisfies Handle;
