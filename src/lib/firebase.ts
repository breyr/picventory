import { PUBLIC_FIREBASE_API_KEY, PUBLIC_FIREBASE_APP_ID, PUBLIC_FIREBASE_AUTH_DOMAIN, PUBLIC_FIREBASE_MEASUREMENT_ID, PUBLIC_FIREBASE_MESSAGING_SENDER_ID, PUBLIC_FIREBASE_PROJECT_ID, PUBLIC_FIREBASE_STORAGE_BUCKET, PUBLIC_MODE } from "$app/env/public";
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, onAuthStateChanged, type Auth, type User } from "firebase/auth";
import { collection, connectFirestoreEmulator, doc, getFirestore, onSnapshot, query, where, type Firestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";
import { derived, writable, type Readable } from "svelte/store";
import type { UserData, UserItem } from "./customtypes";

const firebaseConfig = {
    apiKey: PUBLIC_FIREBASE_API_KEY,
    authDomain: PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: PUBLIC_FIREBASE_APP_ID,
    measurementId: PUBLIC_FIREBASE_MEASUREMENT_ID
};

const isBrowser = Boolean(globalThis.window);

export const app = isBrowser
    ? (getApps().length === 0 ? initializeApp(firebaseConfig) : getApp())
    : (null as unknown as FirebaseApp);
export const db = isBrowser ? getFirestore(app) : (null as unknown as Firestore);
export const auth = isBrowser ? getAuth(app) : (null as unknown as Auth);
export const storage = isBrowser ? getStorage(app) : (null as unknown as FirebaseStorage);

interface ItemWithUpdatedAt {
    updatedAt: Date | number;
}

const EMULATORS_CONNECTED_KEY = Symbol.for("picventory.emulatorsConnected");

// use emulators on dev
if (isBrowser && PUBLIC_MODE == "dev" && !(globalThis as Record<PropertyKey, unknown>)[EMULATORS_CONNECTED_KEY]) {
    const emulatorHost = globalThis.window.location.hostname || "localhost";
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`);
    connectFirestoreEmulator(db, emulatorHost, 8080);
    connectStorageEmulator(storage, emulatorHost, 9199);
    (globalThis as Record<PropertyKey, unknown>)[EMULATORS_CONNECTED_KEY] = true;
}

// TODO there is an unsubscribing error when signing out

/**
 * @returns a store with the current firebase user
 */
function userStore() {
    let unsubscribe: () => void;
    // if auth object isn't here or if we are on the server
    if (!auth || !globalThis.window) {
        console.warn('Auth is not initialized or not in browser');
        const { subscribe } = writable<User | null>(null);
        return {
            subscribe,
        }
    }

    const { subscribe } = writable(auth?.currentUser ?? null, (set) => {
        unsubscribe = onAuthStateChanged(auth, (user) => {
            set(user);
        });

        return () => unsubscribe();
    })

    return {
        subscribe
    };
}

export const user = userStore();

/**
 * @param  {string} path document path or reference
 * @returns a store with realtime updates on document data
 */
export function docStore<T>(path: string) {
    let unsubscribe: () => void;

    const docRef = doc(db, path);

    // listening for new documents with the uid of the current signed in user
    const { subscribe } = writable<T | null>(null, (set) => {
        unsubscribe = onSnapshot(docRef, (snapshot) => {
            set((snapshot.data() as T) ?? null);
        });

        return () => unsubscribe();
    });

    return {
        subscribe,
        ref: docRef,
        id: docRef.id
    }
}

// derived store from $user
export const userData: Readable<UserData | null> = derived(user, ($user, set) => {
    if ($user) {
        return docStore<UserData>(`users/${$user.uid}`).subscribe(set);
    } else {
        set(null);
    }
});

/**
 * @param  {string} firebase user id
 * @returns a store with realtime updates on items data
 */
export function itemsStore<T extends ItemWithUpdatedAt>(uid: string) {
    let unsubscribe: () => void;

    const collectionRef = collection(db, 'items');
    const q = query(collectionRef, where('uid', '==', uid));

    const { subscribe } = writable<{ id: string, data: T }[] | null>(null, (set) => {
        unsubscribe = onSnapshot(q, (snapshot) => {
            const items = snapshot.docs.map(doc => ({ id: doc.id, data: doc.data() as T }));
            set(items);
        });

        return () => unsubscribe();
    })

    return {
        subscribe,
    };
}

// derived store form $user to get all items associated with $user
export const userItems: Readable<{ id: string, data: UserItem }[] | null> = derived(user, ($user, set) => {
    if ($user) {
        return itemsStore<UserItem>($user.uid).subscribe(set);
    } else {
        set(null);
    }
})