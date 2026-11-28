import { FB_CLIENT_EMAIL, FB_PRIVATE_KEY, FB_PROJECT_ID } from '$app/env/private';
import { PUBLIC_MODE } from '$app/env/public';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

if (PUBLIC_MODE === 'dev') {
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
    process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
}

if (getApps().length === 0) {
    initializeApp({
        credential: cert({
            projectId: FB_PROJECT_ID,
            clientEmail: FB_CLIENT_EMAIL,
            privateKey: FB_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
    });
}


export const adminDB = getFirestore();
export const adminAuth = getAuth();