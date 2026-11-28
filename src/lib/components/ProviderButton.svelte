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
        <i class="fa-brands fa-google"></i>
        Sign In With Google
    </button>
    {#if errorMessage}
        <p class="text-error text-sm text-center" role="alert">{errorMessage}</p>
    {/if}
</div>
