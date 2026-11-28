<script lang="ts">
    import { goto } from "$app/navigation";
    import AuthCheck from "$lib/components/AuthCheck.svelte";
    import NewTagForm from '$lib/components/NewTagForm.svelte';
    import { db, user, userData } from '$lib/firebase';
    import { ArrowRight, Plus } from '@lucide/svelte';
    import { doc, updateDoc } from 'firebase/firestore';
    import { writable } from "svelte/store";

    let showFormStore = writable(false);
    let completingRegistration = false;
    let errorMessage = "";

    $: userTags = $userData?.tags ?? [];

    async function completeRegistration() {
        if (!$user || completingRegistration) return;
        errorMessage = "";
        completingRegistration = true;
        try {
            const ref = doc(db, "users", $user.uid);
            await updateDoc(ref, {
                registrationComplete: true
            });
            await goto(`/${$userData?.username}/items`);
        } catch {
            errorMessage = "Could not finish setup. Please try again.";
        } finally {
            completingRegistration = false;
        }
    }
</script>

<AuthCheck>
    <h2 class="text-3xl font-bold text-center mb-3">Add some tags</h2>
    <p class="mt-4 text-center text-base-content/70">Tags on your account:</p>
    <div class="flex flex-wrap gap-2 items-center justify-center my-5">
        {#if userTags.length === 0}
            <p class="text-sm text-base-content/60">Add at least one tag to continue.</p>
        {:else}
            {#each userTags as tag}
                <span class="badge badge-primary font-semibold"># {tag}</span>
            {/each}
        {/if}
    </div>
    {#if $showFormStore}
        <NewTagForm {showFormStore} />
    {:else}
        <div class="flex flex-col items-center gap-3">
            <button type="button" class="btn btn-primary sm:w-96 w-full min-h-12" on:click={() => showFormStore.set(true)} disabled={completingRegistration}>
                <Plus class="w-4 h-4" aria-hidden="true" />
                Create a new tag
            </button>
            {#if userTags.length >= 1}
                <div class="divider w-full sm:w-96 mx-auto my-1 text-xs text-base-content/60">Done? Add your first item</div>
                <button type="button" on:click={completeRegistration} class="btn btn-outline sm:w-96 w-full min-h-12" disabled={completingRegistration}>
                    {#if completingRegistration}
                        <span class="loading loading-dots loading-md"></span>
                    {/if}
                    Continue <ArrowRight class="w-4 h-4" aria-hidden="true" />
                </button>
            {/if}
            {#if errorMessage}
                <p class="text-error text-sm text-center" role="alert">{errorMessage}</p>
            {/if}
        </div>
    {/if}
</AuthCheck>
