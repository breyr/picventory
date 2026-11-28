<script lang="ts">
	import { goto } from "$app/navigation";
	import ProviderButton from "$lib/components/ProviderButton.svelte";
	import { userData } from "$lib/firebase";
	import { writable } from "svelte/store";
	import { fade } from "svelte/transition";

    let loadingStore = writable(false);

    // redirect based on registration progress
    $: if ($userData) {
        loadingStore.set(false);
        if ($userData.registrationComplete && $userData.username) {
            goto(`/${$userData.username}/items`);
        } else if ($userData.username) {
            goto('/register/tags');
        } else {
            goto('/register/username');
        }
    }
</script>

<main class="flex-1 flex flex-col justify-center p-5 items-center" in:fade={{ duration: 300 }}>
    <h1 class="text-5xl mb-10 text-center font-bold">Picventory</h1>
    <button
        type="button"
        class="btn btn-primary sm:w-96 w-full min-h-12"
        on:click={async () => await goto('/register')}
        disabled={$loadingStore}
    >
        Get Started
    </button>
    <div class="divider w-full sm:w-96 mx-auto my-5 text-xs text-base-content/70">
        or log in if you already have an account
    </div>
    <ProviderButton {loadingStore} />
    <span class="loading loading-dots loading-lg mx-auto mt-3" class:hidden={!$loadingStore}></span>
</main>
