<script lang="ts">
    import { auth } from '$lib/firebase';
    import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
    import { writable, type Writable } from 'svelte/store';

    export let loadingStore: Writable<boolean> = writable(false);

    let errorMessage = '';

    async function signInWithGoogle() {
        errorMessage = '';
        loadingStore.set(true);
        try {
            const provider = new GoogleAuthProvider();
            const credential = await signInWithPopup(auth, provider);
            const idToken = await credential.user.getIdToken();

            const res = await fetch("/api/signin", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ idToken }),
            });

            if (!res.ok) {
                await signOut(auth);
                errorMessage = 'Sign-in failed on the server. Please try again.';
            }
        } catch (err: unknown) {
            if (typeof err === 'object' && err !== null && 'code' in err && err.code === 'auth/popup-closed-by-user') {
                return;
            }
            if (typeof err === 'object' && err !== null && 'code' in err && err.code === 'auth/popup-blocked') {
                errorMessage = 'Sign-in popup was blocked. Please allow popups and try again.';
            } else {
                console.error(err);
                errorMessage = 'Could not sign in right now. Please try again.';
            }
        } finally {
            loadingStore.set(false);
        }
    }
</script>

<div class="flex flex-col items-center w-full sm:w-96 gap-2">
    <button
        type="button"
        class="btn btn-success w-full min-h-12"
        on:click={signInWithGoogle}
        disabled={$loadingStore}
    >
        <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z" />
        </svg>
        Sign In With Google
    </button>
    {#if errorMessage}
        <p class="text-error text-sm text-center" role="alert">{errorMessage}</p>
    {/if}
</div>
