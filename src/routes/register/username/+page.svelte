<script lang="ts">
    import AuthCheck from "$lib/components/AuthCheck.svelte";
    import { db, user, userData } from "$lib/firebase";
    import { isValidSlugName, SLUG_ERROR } from "$lib/validation";
    import { ArrowRight } from "@lucide/svelte";
    import { doc, getDoc, writeBatch } from "firebase/firestore";
    import { onDestroy } from "svelte";

    let username = "";
    let loading = false;
    let saving = false;
    let isAvailable = false;
    let errorMessage = "";
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;

    $: isValid = isValidSlugName(username);
    $: isTouched = username.length > 0;
    $: isTaken = isValid && !isAvailable && !loading && !errorMessage;

    onDestroy(() => {
        clearTimeout(debounceTimer);
    });

    function checkAvailability() {
        clearTimeout(debounceTimer);
        isAvailable = false;
        errorMessage = "";

        if (!isValidSlugName(username)) {
            loading = false;
            return;
        }

        loading = true;
        const targetUsername = username;
        debounceTimer = setTimeout(async () => {
            try {
                const ref = doc(db, "usernames", targetUsername);
                const exists = await getDoc(ref).then((snapshot) => snapshot.exists());
                if (username === targetUsername) {
                    isAvailable = !exists;
                }
            } catch {
                if (username === targetUsername) {
                    errorMessage = "Could not check username availability. Please try again.";
                }
            } finally {
                if (username === targetUsername) {
                    loading = false;
                }
            }
        }, 500);
    }

    async function confirmUsername() {
        if (!$user || !isAvailable || !isValid || saving) return;
        errorMessage = "";
        saving = true;
        try {
            const batch = writeBatch(db);
            batch.set(doc(db, "usernames", username), { uid: $user.uid });
            batch.set(doc(db, "users", $user.uid), {
                username,
                tags: [],
                registrationComplete: false
            });
            await batch.commit();
            username = '';
            isAvailable = false;
        } catch {
            errorMessage = "Could not claim that username. Please try another one.";
        } finally {
            saving = false;
        }
    }
</script>

<AuthCheck>
    <h2 class="text-3xl text-center font-bold mb-3">Select Username</h2>
    {#if $userData?.username}
        <div class="text-center flex flex-col items-center gap-2">
            <p>
                Your username is <span class="text-primary font-semibold">@{$userData.username}</span>
            </p>
            <p class="italic text-sm text-base-content/70">(usernames cannot be changed)</p>
            <a class="btn btn-primary my-3 w-full sm:w-96 min-h-12" href="/register/tags">
                Continue <ArrowRight class="w-4 h-4" aria-hidden="true" />
            </a>
        </div>
    {:else}
        <form class="text-center flex flex-col items-center" on:submit|preventDefault={confirmUsername}>
            <fieldset class="fieldset w-full max-w-xs">
                <legend class="fieldset-legend text-sm font-semibold">Username</legend>
                <input
                    type="text"
                    placeholder="Username"
                    class="input w-full min-h-12 text-base"
                    bind:value={username}
                    on:input={checkAvailability}
                    disabled={saving}
                    class:input-error={(!isValid && isTouched) || Boolean(errorMessage)}
                    class:input-warning={isTaken}
                    class:input-success={isAvailable && isValid && !loading}
                />
            </fieldset>
            <div class="my-4 min-h-16 text-center w-full flex flex-col items-center gap-2">
                {#if loading}
                    <p class="text-base-content/70 text-sm">Checking availability of <span class="inline-block max-w-48 truncate align-bottom font-medium">@{username}</span>...</p>
                {/if}
                {#if !isValid && isTouched}
                    <p class="text-error text-sm">{SLUG_ERROR}</p>
                {/if}
                {#if isTaken}
                    <p class="text-warning text-sm"><span class="inline-block max-w-48 truncate align-bottom font-medium">@{username}</span> is not available</p>
                {/if}
                {#if errorMessage}
                    <p class="text-error text-sm" role="alert">{errorMessage}</p>
                {/if}
                {#if isAvailable && isValid}
                    <button type="submit" class="btn btn-primary min-h-12 w-full max-w-xs" disabled={saving}>
                        {#if saving}
                            <span class="loading loading-dots loading-sm"></span>
                        {/if}
                        <span class="truncate">Confirm username @{username}</span>
                    </button>
                {/if}
            </div>
        </form>
    {/if}
</AuthCheck>
