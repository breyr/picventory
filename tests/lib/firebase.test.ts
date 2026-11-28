import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get } from 'svelte/store';

const { docMock, collectionMock, whereMock, queryMock, onSnapshotMock } = vi.hoisted(() => ({
	docMock: vi.fn((_db: unknown, path: string) => ({
		id: path.split('/').pop() ?? '',
		path,
	})),
	collectionMock: vi.fn((_db: unknown, name: string) => ({ name })),
	whereMock: vi.fn((field: string, op: string, value: unknown) => ({ field, op, value })),
	queryMock: vi.fn((col: unknown, cond: unknown) => ({ col, cond })),
	onSnapshotMock: vi.fn(),
}));

vi.mock('$app/env/public', () => ({
	PUBLIC_FIREBASE_API_KEY: 'test-key',
	PUBLIC_FIREBASE_APP_ID: 'test-app',
	PUBLIC_FIREBASE_AUTH_DOMAIN: 'test.firebaseapp.com',
	PUBLIC_FIREBASE_MEASUREMENT_ID: 'G-TEST',
	PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '12345',
	PUBLIC_FIREBASE_PROJECT_ID: 'picventory-test',
	PUBLIC_FIREBASE_STORAGE_BUCKET: 'picventory-test.appspot.com',
	PUBLIC_MODE: 'prod',
}));

vi.mock('firebase/app', () => ({
	getApp: vi.fn(() => ({ name: '[DEFAULT]' })),
	getApps: vi.fn(() => []),
	initializeApp: vi.fn(() => ({ name: '[DEFAULT]' })),
}));

vi.mock('firebase/auth', () => ({
	connectAuthEmulator: vi.fn(),
	getAuth: vi.fn(() => null),
	onAuthStateChanged: vi.fn(),
}));

vi.mock('firebase/firestore', () => ({
	collection: collectionMock,
	connectFirestoreEmulator: vi.fn(),
	doc: docMock,
	getFirestore: vi.fn(() => ({ type: 'firestore' })),
	onSnapshot: onSnapshotMock,
	query: queryMock,
	where: whereMock,
}));

vi.mock('firebase/storage', () => ({
	connectStorageEmulator: vi.fn(),
	getStorage: vi.fn(() => ({ type: 'storage' })),
}));

import { docStore, itemsStore, userData, userItems } from '../../src/lib/firebase';

describe('firebase stores', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('docStore exposes ref and id and emits snapshot data or null', () => {
		onSnapshotMock.mockImplementation((_ref, cb: (snap: { data: () => unknown }) => void) => {
			cb({ data: () => ({ username: 'alice', tags: ['candles'], registrationComplete: true }) });
			return vi.fn();
		});

		const store = docStore<{ username: string }>('users/uid-1');
		expect(store.id).toBe('uid-1');
		expect(get(store)).toEqual({ username: 'alice', tags: ['candles'], registrationComplete: true });
	});

	it('docStore emits null when snapshot data is undefined', () => {
		onSnapshotMock.mockImplementation((_ref, cb: (snap: { data: () => unknown }) => void) => {
			cb({ data: () => undefined });
			return vi.fn();
		});

		const store = docStore<{ username: string }>('users/missing');
		expect(get(store)).toBeNull();
	});

	it('itemsStore queries items for uid and maps docs to id + data', () => {
		const updatedAt = new Date();
		onSnapshotMock.mockImplementation(
			(_q, cb: (snap: { docs: Array<{ id: string; data: () => unknown }> }) => void) => {
				cb({
					docs: [
						{ id: 'item-1', data: () => ({ name: 'Candle', updatedAt }) },
						{ id: 'item-2', data: () => ({ name: 'Soap', updatedAt }) },
					],
				});
				return vi.fn();
			},
		);

		const store = itemsStore<{ name: string; updatedAt: Date }>('uid-1');
		const items = get(store);

		expect(collectionMock).toHaveBeenCalledWith(null, 'items');
		expect(whereMock).toHaveBeenCalledWith('uid', '==', 'uid-1');
		expect(items).toEqual([
			{ id: 'item-1', data: { name: 'Candle', updatedAt } },
			{ id: 'item-2', data: { name: 'Soap', updatedAt } },
		]);
	});

	it('userData and userItems emit null when no user is signed in', () => {
		expect(get(userData)).toBeNull();
		expect(get(userItems)).toBeNull();
	});
});
