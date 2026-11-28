import path from 'node:path';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			adapter: adapter({
				out: 'build',
			}),
			csrf: {
				trustedOrigins: [
					'https://picventory.web.app',
					'https://picventory.firebaseapp.com',
					'https://picventory--dev-dsy9dfn8.web.app',
				],
			},
		}),
	],
	resolve: {
		alias: {
			$lib: path.resolve('src/lib'),
		},
	},
	test: {
		include: ['tests/**/*.test.ts'],
		environment: 'node',
	},
});
