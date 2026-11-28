<script lang="ts">
	import { enhance } from "$app/forms";
	import AuthCheck from "$lib/components/AuthCheck.svelte";
	import Modal from "$lib/components/Modal.svelte";
	import NewTagForm from "$lib/components/NewTagForm.svelte";
	import ServerActionMessageToast from "$lib/components/ServerActionMessageToast.svelte";
	import { notificationStore } from "$lib/customStores";
	import { userData } from "$lib/firebase";
	import { Plus, X } from "@lucide/svelte";
	import { writable } from "svelte/store";
	import type { ActionData } from "./$types";

    export let form: ActionData;

    let showFormStore = writable(false);
    let searchTerm = "";
    let pendingTagDelete: string | null = null;
    let showDeleteModal = false;
    let deletingTag = false;
    let deleteForm: HTMLFormElement;

    $: loading = $userData === null;
    $: userTags = $userData?.tags ?? [];
    $: filteredTags = userTags.filter(t => t.toLowerCase().includes(searchTerm.toLowerCase()));
    $: filteredTagsLength = filteredTags.length;
    $: prefillTagName = filteredTagsLength === 0 ? searchTerm.trim() : "";

    function promptDeleteTag(tag: string) {
        pendingTagDelete = tag;
        showDeleteModal = true;
    }

    function submitDeleteTag() {
        showDeleteModal = false;
        deleteForm?.requestSubmit();
    }
</script>

<AuthCheck>
    <div class="flex-1 px-4 py-4 sm:w-2/3 max-w-xl sm:mx-auto w-full flex flex-col gap-3">
        <div class="flex flex-col gap-3">
            <label class="input w-full min-w-0 min-h-12 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="w-4 h-4 opacity-70 shrink-0" aria-hidden="true"><path fill-rule="evenodd" d="M9.965 11.026a5 5 0 1 1 1.06-1.06l2.755 2.754a.75.75 0 1 1-1.06 1.06l-2.755-2.754ZM10.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z" clip-rule="evenodd" /></svg>
                <input type="text" class="grow min-w-0 text-base" placeholder="Search tags..." aria-label="Search tags" bind:value={searchTerm}/>
                {#if searchTerm}
                    <button
                        type="button"
                        class="btn btn-ghost btn-xs min-h-8 min-w-8 px-1.5"
                        aria-label="Clear tag search"
                        on:click={() => (searchTerm = "")}
                    >
                        <X class="w-4 h-4" aria-hidden="true" />
                    </button>
                {/if}
            </label>
            {#if $showFormStore}
                <NewTagForm {showFormStore} initialTagName={prefillTagName} />
            {:else}
                <button type="button" class="btn btn-primary w-full min-h-12" on:click={() => showFormStore.set(!$showFormStore)}>
                    <Plus class="w-4 h-4" aria-hidden="true" />
                    Add a New Tag
                </button>
            {/if}
        </div>

        <p class="text-xs text-base-content/70 text-center">
            Tags help group your photos. You need at least 1 tag.
        </p>

        <div class="flex-1 overflow-auto flex flex-col gap-2 w-full">
            {#if loading}
                <div class="flex justify-center py-6">
                    <span class="loading loading-dots loading-md"></span>
                </div>
            {:else if filteredTagsLength === 0 && searchTerm}
                <p class="text-center py-4">No tags matching search: <span class="font-semibold text-primary inline-block max-w-52 truncate align-bottom">{searchTerm}</span></p>
            {:else if filteredTagsLength === 0}
                <p class="text-center py-4 text-base-content/70">You have no tags.</p>
            {:else}
                {#each filteredTags as tag}
                    <div class="flex flex-row justify-between items-center gap-3 bg-base-200 border border-base-300 px-4 py-2.5 rounded-box min-h-14">
                        <p class="font-semibold text-base truncate min-w-0"># {tag}</p>
                        <button
                            type="button"
                            class="btn btn-soft btn-error btn-sm min-h-11 gap-1.5"
                            disabled={deletingTag}
                            on:click={() => promptDeleteTag(tag)}
                        >
                            <X class="w-4 h-4" aria-hidden="true" />
                            <span>Remove</span>
                        </button>
                    </div>
                {/each}
            {/if}
        </div>

        <form
            bind:this={deleteForm}
            method="POST"
            class="hidden"
            use:enhance={() => {
                deletingTag = true;
                return async ({ result, update }) => {
                    deletingTag = false;
                    await update();
                    if (result.type === 'success') {
                        notificationStore.set(`Removed # ${pendingTagDelete ?? 'tag'}`);
                    }
                    pendingTagDelete = null;
                };
            }}
        >
            <input type="hidden" value={pendingTagDelete ?? ''} name="tagName" />
        </form>

        <Modal bind:showModal={showDeleteModal}>
            <div slot="header">
                <h2 class="text-lg font-bold">Remove # {pendingTagDelete}?</h2>
            </div>
            <p class="text-sm text-base-content/70 mb-5">
                This tag will be removed from your tag list and from any items currently using it.
            </p>
            <div class="grid grid-cols-2 gap-2">
                <button type="button" class="btn btn-outline min-h-11" on:click={() => (showDeleteModal = false)}>
                    Cancel
                </button>
                <button type="button" class="btn btn-error min-h-11" on:click={submitDeleteTag}>
                    Yes, Remove
                </button>
            </div>
        </Modal>

        {#if form?.message}
            <ServerActionMessageToast customMessage={form.message}/>
        {/if}
    </div>
</AuthCheck>
