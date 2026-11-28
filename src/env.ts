import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	FB_CLIENT_EMAIL: { static: true },
	FB_PRIVATE_KEY: { static: true },
	FB_PROJECT_ID: { static: true },
	PUBLIC_FIREBASE_API_KEY: { public: true, static: true },
	PUBLIC_FIREBASE_APP_ID: { public: true, static: true },
	PUBLIC_FIREBASE_AUTH_DOMAIN: { public: true, static: true },
	PUBLIC_FIREBASE_MEASUREMENT_ID: { public: true, static: true },
	PUBLIC_FIREBASE_MESSAGING_SENDER_ID: { public: true, static: true },
	PUBLIC_FIREBASE_PROJECT_ID: { public: true, static: true },
	PUBLIC_FIREBASE_STORAGE_BUCKET: { public: true, static: true },
	PUBLIC_MODE: { public: true, static: true },
});
