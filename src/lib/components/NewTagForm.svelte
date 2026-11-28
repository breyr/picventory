<script lang="ts">
	import type { UserData } from "$lib/customtypes";
	import { db, user } from '$lib/firebase';
	import { isValidSlugName, SLUG_ERROR } from "$lib/validation";
	import { arrayUnion, doc, getDoc, updateDoc } from 'firebase/firestore';
	import { Plus } from "@lucide/svelte";
	import { onDestroy, onMount } from "svelte";
	import { quintOut } from "svelte/easing";
	import type { Writable } from "svelte/store";
	import { slide } from "svelte/transition";

    export let showFormStore: Writable<boolean>;
    export let initialTagName = "";

    let newTagName = initialTagName;
    let loading = false;
    let isAvailable = false;
    let saving = false;
    let errorMessage = "";
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;

    $: isValid = isValidSlugName(newTagName);
    $: isTouched = newTagName.length > 0;
    $: isTaken = isValid && !isAvailable && !loading && !errorMessage;

    onMount(() => {
        if (newTagName) {
            checkTagAvailability();
        }
    });

    onDestroy(() => {
        clearTimeout(debounceTimer);
    });

    function checkTagAvailability() {
        clearTimeout(debounceTimer);
        isAvailable = false;
        errorMessage = "";

        if (!isValidSlugName(newTagName)) {
            loading = false;
            return;
        }

        loading = true;
        const targetTag = newTagName;
        debounceTimer = setTimeout(async () => {
            try {
                if (!$user) {
                    errorMessage = "Please sign in again before adding tags.";
                    return;
                }
                const ref = doc(db, "users", $user.uid);
                const snapshot = await getDoc(ref);
                if (newTagName !== targetTag) return;
                const data = snapshot.data() as UserData | undefined;
                const existingLower = (data?.tags ?? []).map((t) => t.toLowerCase());
                isAvailable = snapshot.exists() && !existingLower.includes(targetTag.toLowerCase());
                if (!snapshot.exists()) {
                    errorMessage = "Finish choosing your username first.";
                }
            } catch {
                if (newTagName === targetTag) {
                    errorMessage = "Could not check tag availability. Please try again.";
                }
            } finally {
                if (newTagName === targetTag) {
                    loading = false;
                }
            }
        }, 500);
    }

    async function saveTag() {
        if (!$user || !isAvailable || !isValid || saving) return;
        errorMessage = "";
        saving = true;
        try {
            const ref = doc(db, "users", $user.uid);
            await updateDoc(ref, {
                tags: arrayUnion(newTagName)
            });
            newTagName = '';
            isAvailable = false;
        } catch {
            errorMessage = "Could not save tag. Please try again.";
        } finally {
            saving = false;
        }
    }
</script>

<form
    class="w-full flex flex-col gap-2 bg-base-200 border border-base-300 rounded-box p-4"
    transition:slide={{ duration: 300, easing: quintOut, axis: 'y' }}
    on:submit|preventDefault={saveTag}
>
    <fieldset class="fieldset w-full">
        <legend class="fieldset-legend text-sm font-semibold">New Tag</legend>
        <input
            type="text"
            placeholder="tag name"
            class="input w-full min-h-12 text-base"
            class:input-error={(!isValid && isTouched) || Boolean(errorMessage)}
            class:input-warning={isTaken}
            class:input-success={isAvailable && isValid && !loading}
            bind:value={newTagName}
            on:input={checkTagAvailability}
            disabled={saving}
        />
    </fieldset>
    {#if loading}
        <p class="text-base-content/70 text-sm">Checking availability of <span class="inline-block max-w-48 truncate align-bottom font-medium">#{newTagName}</span>...</p>
    {/if}
    {#if !isValid && isTouched}
        <p class="text-error text-sm">{SLUG_ERROR}</p>
    {/if}
    {#if isTaken}
        <p class="text-warning text-sm"><span class="inline-block max-w-48 truncate align-bottom font-medium">#{newTagName}</span> is already saved</p>
    {/if}
    {#if errorMessage}
        <p class="text-error text-sm" role="alert">{errorMessage}</p>
    {/if}
    <div class="flex flex-row w-full justify-end gap-2 mt-1">
        {#if isAvailable && isValid}
            <button
                type="submit"
                class="btn btn-primary min-h-11"
                disabled={saving}
            >
                {#if saving}
                    <span class="loading loading-dots loading-sm"></span>
                {:else}
                    <Plus class="w-4 h-4" aria-hidden="true" />
                {/if}
                Add Tag
            </button>
        {/if}
        <button
            type="button"
            class="btn btn-outline min-h-11"
            disabled={saving}
            on:click={() => { newTagName = ''; errorMessage = ''; showFormStore.set(!$showFormStore); }}
        >
            Done
        </button>
    </div>
</form>
