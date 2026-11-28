<script lang="ts">
    import { goto } from '$app/navigation';
    import ProviderButton from '$lib/components/ProviderButton.svelte';
    import { auth, user, userData } from '$lib/firebase';
    import { ArrowRight } from '@lucide/svelte';
    import { signOut } from 'firebase/auth';
    import { writable } from "svelte/store";
    import { fly } from 'svelte/transition';

    let loadingStore = writable(false);
    let signingOut = false;
    let errorMessage = "";

    $: if ($userData) {
        loadingStore.set(false);
    }

    async function signOutSSR() {
        if (signingOut) return;
        errorMessage = "";
        signingOut = true;
        try {
            const res = await fetch("/api/signin", { method: "DELETE" });
            if (!res.ok) {
                throw new Error("Sign-out failed");
            }
            await signOut(auth);
        } catch {
            errorMessage = "Could not sign out. Please try again.";
        } finally {
            signingOut = false;
        }
    }
</script>

<main class="flex-1 flex sm:items-center flex-col justify-center gap-4">
    <h2 class="mx-auto text-3xl font-bold text-center">Log into Picventory</h2>
    {#if $user}
        <div in:fly={{ x: '-100%', duration: 300 }} class="flex flex-col w-full sm:w-96 gap-3">
            <h3 class="text-center text-base">
                Welcome, <span class="text-primary font-semibold">{$user.displayName ?? "there"}</span>
            </h3>
            <button
                type="button"
                class="btn btn-primary w-full min-h-12"
                on:click={async () => await goto("/register/username")}
                disabled={signingOut}
            >
                Continue <ArrowRight class="w-4 h-4" aria-hidden="true" />
            </button>
            <button
                type="button"
                class="btn btn-soft btn-error w-full min-h-11"
                on:click={signOutSSR}
                disabled={signingOut}
            >
                {signingOut ? "Signing out..." : "Wrong account? Sign out"}
            </button>
            {#if errorMessage}
                <p class="text-error text-sm text-center" role="alert">{errorMessage}</p>
            {/if}
        </div>
    {:else}
        <div class="flex flex-col items-center gap-3 w-full">
            <ProviderButton {loadingStore} />
            <span class="loading loading-dots loading-lg" class:hidden={!$loadingStore}></span>
        </div>
    {/if}
</main>
