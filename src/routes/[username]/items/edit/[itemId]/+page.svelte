<script lang="ts">
	import { goto } from "$app/navigation";
	import { page } from "$app/state";
	import AuthCheck from "$lib/components/AuthCheck.svelte";
	import ClickableTag from "$lib/components/ClickableTag.svelte";
	import Modal from "$lib/components/Modal.svelte";
	import { notificationStore, selectedNewItemTagsStore } from "$lib/customStores";
	import type { UserItem } from "$lib/customtypes";
	import { formatTimestamp } from "$lib/formatDate";
	import { db, storage, user, userData, userItems } from "$lib/firebase";
	import { compressImage, INVALID_IMAGE_ERROR, isAllowedImageFile } from "$lib/imageCompression";
	import { ArrowLeft, Camera, Image as ImageIcon, Save, X } from "@lucide/svelte";
	import { isValidItemDescription, isValidItemName, ITEM_DESC_ERROR, ITEM_NAME_ERROR } from "$lib/validation";
	import { deleteDoc, doc, getDoc, updateDoc } from "firebase/firestore";
	import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
	import { onDestroy } from 'svelte';

    let itemName = "";
    let itemDesc = "";
    let itemTags: string[] = [];
    let storedTags: string[] | undefined;
    let newItemPhoto: File | null = null;
    let newPhotoPreview: string | null = null;
    let existingPhotoURL = "";
    let fileInput: HTMLInputElement;
    let uploading = false;
    let deleting = false;
    let loading = true;
    let loadedItemId: string | null = null;
    let loadError = "";
    let showDeleteModal = false;
    let createdAt: UserItem["createdAt"] | undefined;
    let updatedAt: UserItem["updatedAt"] | undefined;
    let initialName = "";
    let initialDesc = "";
    let initialTags: string[] = [];

    $: isNameValid = isValidItemName(itemName);
    $: isDescValid = isValidItemDescription(itemDesc);
    $: isNameTouched = itemName.length > 0;
    $: isDescTouched = itemDesc.length > 0;

    $: storedTags = $userData?.tags;
    $: itemTags = $selectedNewItemTagsStore;
    $: imagePreview = newPhotoPreview ?? (existingPhotoURL || null);
    $: isDirty =
        itemName !== initialName ||
        itemDesc !== initialDesc ||
        newItemPhoto !== null ||
        JSON.stringify(itemTags) !== JSON.stringify(initialTags);

    $: if ($user && page.params.itemId && loadedItemId !== page.params.itemId) {
        loadItem(page.params.itemId, $user.uid);
    }

    function applyLoadedItem(data: UserItem) {
        existingPhotoURL = data.photoURL;
        itemName = data.name;
        itemDesc = data.description;
        itemTags = data.tags;
        initialName = data.name;
        initialDesc = data.description;
        initialTags = [...data.tags];
        createdAt = data.createdAt;
        updatedAt = data.updatedAt;
        selectedNewItemTagsStore.set(itemTags);
    }

    async function loadItem(itemId: string, uid: string) {
        loadedItemId = itemId;
        loadError = "";

        const cachedItem = $userItems?.find((item) => item.id === itemId);
        if (cachedItem) {
            await Promise.resolve();
            if (cachedItem.data.uid !== uid) {
                loadError = "You do not own that item.";
                loading = false;
                return;
            }
            applyLoadedItem(cachedItem.data);
            loading = false;
            return;
        }

        loading = true;
        try {
            const docRef = doc(db, `items/${itemId}`);
            const docSnapshot = await getDoc(docRef);
            if (!docSnapshot.exists()) {
                loadError = "That item doesn't exist.";
                return;
            }
            const data = docSnapshot.data() as UserItem;
            if (data.uid !== uid) {
                loadError = "You do not own that item.";
                return;
            }
            applyLoadedItem(data);
        } catch {
            loadError = "Could not load this item. Please try again.";
        } finally {
            loading = false;
        }
    }

    function handleFileSelect(event: Event) {
        const input = event.currentTarget as HTMLInputElement;
        const selected = input.files?.[0] ?? null;
        if (!selected) return;
        if (!isAllowedImageFile(selected)) {
            input.value = "";
            notificationStore.set(INVALID_IMAGE_ERROR);
            return;
        }
        if (newPhotoPreview) {
            URL.revokeObjectURL(newPhotoPreview);
        }
        newItemPhoto = selected;
        newPhotoPreview = URL.createObjectURL(selected);
    }

    onDestroy(() => {
        if (newPhotoPreview) {
            URL.revokeObjectURL(newPhotoPreview);
        }
        selectedNewItemTagsStore.set([]);
    });

    async function uploadItem() {
        if (!$user || !page.params.itemId || !isNameValid || !isDescValid || uploading || deleting) return;
        try {
            uploading = true;
            const previousPhotoURL = existingPhotoURL;
            let newUploadedURL: string | null = null;

            if (newItemPhoto) {
                const { blob, extension, contentType } = await compressImage(newItemPhoto);
                const randomId = `${Date.now()}-${Math.random().toString(36).substring(2)}`;
                const storageRef = ref(storage, `users/${$user.uid}/${randomId}.${extension}`);
                const result = await uploadBytes(storageRef, blob, {
                    contentType,
                    cacheControl: 'public,max-age=31536000',
                });
                newUploadedURL = await getDownloadURL(result.ref);
            }

            const finalPhotoURL = newUploadedURL ?? existingPhotoURL;
            const itemRef = doc(db, `items/${page.params.itemId}`);
            const now = Date.now();
            await updateDoc(itemRef, {
                name: itemName,
                description: itemDesc,
                photoURL: finalPhotoURL,
                tags: itemTags,
                uid: $user.uid,
                updatedAt: now,
            });

            if (newUploadedURL && previousPhotoURL) {
                try {
                    await deleteObject(ref(storage, previousPhotoURL));
                } catch {
                    // Ignore missing old photo errors
                }
            }

            if (newPhotoPreview) {
                URL.revokeObjectURL(newPhotoPreview);
            }
            existingPhotoURL = finalPhotoURL;
            newPhotoPreview = null;
            newItemPhoto = null;
            if (fileInput) {
                fileInput.value = "";
            }
            initialName = itemName;
            initialDesc = itemDesc;
            initialTags = [...itemTags];
            updatedAt = now;

            notificationStore.set("Item updated");
        } catch {
            notificationStore.set("Error updating item, please try again");
        } finally {
            uploading = false;
        }
    }

    async function confirmDeleteItem() {
        if (!page.params.itemId || deleting) return;
        showDeleteModal = false;
        try {
            deleting = true;
            await deleteDoc(doc(db, `items/${page.params.itemId}`));
            if (existingPhotoURL) {
                try {
                    await deleteObject(ref(storage, existingPhotoURL));
                } catch {
                    // Ignore missing photo errors
                }
            }
            notificationStore.set("Item deleted");
            await goto(`/${$userData?.username ?? page.params.username}/items`);
        } catch {
            notificationStore.set("Error deleting item, please try again");
        } finally {
            deleting = false;
        }
    }
</script>

<AuthCheck>
    <div class="flex-1 flex flex-col px-4 py-4 sm:w-2/3 max-w-xl w-full sm:mx-auto gap-3">
        <a href={`/${$userData?.username ?? page.params.username}/items`} class="btn btn-ghost btn-sm self-start px-1 text-primary min-h-11">
            <ArrowLeft class="w-4 h-4" aria-hidden="true" /> Back to Items
        </a>

        {#if loading}
            <div class="flex flex-col gap-4 w-full">
                <div class="skeleton mx-auto w-48 h-48"></div>
                <div class="skeleton h-12 w-full"></div>
                <div class="skeleton h-12 w-full"></div>
                <div class="skeleton w-full h-24"></div>
            </div>
        {:else if loadError}
            <div class="bg-base-200 border border-base-300 rounded-box p-6 text-center flex flex-col items-center gap-3">
                <p class="text-error font-semibold">{loadError}</p>
                <a href={`/${$userData?.username ?? page.params.username}/items`} class="btn btn-primary min-h-11">
                    Return to Items
                </a>
            </div>
        {:else}
            <div class="border-2 border-dashed border-base-300 rounded-box p-4 bg-base-200/40 flex flex-col items-center gap-3">
                {#if imagePreview}
                    <div class="h-44 w-44 rounded-box overflow-hidden border border-base-300 bg-base-100">
                        <img src={imagePreview} alt="preview" class="w-full h-full object-contain" />
                    </div>
                {:else}
                    <div class="border border-base-300 bg-base-100 rounded-box h-32 w-32 flex items-center justify-center text-base-content/50">
                        <ImageIcon class="w-12 h-12" aria-hidden="true" />
                    </div>
                {/if}
                <input
                    bind:this={fileInput}
                    type="file"
                    class="hidden"
                    accept="image/*"
                    capture="environment"
                    on:change={handleFileSelect}
                />
                <button
                    type="button"
                    class="btn btn-outline w-full min-h-11"
                    on:click={() => fileInput.click()}
                    disabled={uploading || deleting}
                >
                    <Camera class="w-4 h-4" aria-hidden="true" />
                    {imagePreview ? "Change Photo" : "Take or Choose Photo"}
                </button>
            </div>

            <fieldset class="fieldset w-full">
                <legend class="fieldset-legend text-sm font-semibold">Item Name</legend>
                <input
                    type="text"
                    class="input w-full min-h-12 text-base"
                    class:input-success={isNameValid && isNameTouched}
                    class:input-error={!isNameValid && isNameTouched}
                    placeholder="Item name"
                    bind:value={itemName}
                    disabled={uploading || deleting}
                />
                {#if !isNameValid && isNameTouched}
                    <p class="text-error text-sm mt-1">{ITEM_NAME_ERROR}</p>
                {/if}
            </fieldset>

            <fieldset class="fieldset w-full">
                <legend class="fieldset-legend text-sm font-semibold w-full flex justify-between">
                    <span>Description</span>
                    <span class="badge badge-soft badge-sm">Optional</span>
                </legend>
                <input
                    type="text"
                    class="input w-full min-h-12 text-base"
                    class:input-success={isDescValid && isDescTouched}
                    class:input-error={!isDescValid && isDescTouched}
                    placeholder="Short note about this item..."
                    bind:value={itemDesc}
                    disabled={uploading || deleting}
                />
                {#if !isDescValid && isDescTouched}
                    <p class="text-error text-sm mt-1">{ITEM_DESC_ERROR}</p>
                {/if}
            </fieldset>

            {#if storedTags}
                <div class="flex flex-col gap-2">
                    <h3 class="text-sm font-semibold">Select Tags</h3>
                    <div class="flex flex-wrap gap-2">
                        {#each storedTags as tag}
                            <ClickableTag text={tag} storeName="new item" />
                        {/each}
                    </div>
                </div>
            {/if}

            {#if createdAt || updatedAt}
                <div class="text-xs text-base-content/70 bg-base-200 border border-base-300 rounded-box px-3 py-2 flex flex-col gap-0.5">
                    {#if createdAt}
                        <span>Added: {formatTimestamp(createdAt)}</span>
                    {/if}
                    {#if updatedAt}
                        <span>Last updated: {formatTimestamp(updatedAt)}</span>
                    {/if}
                </div>
            {/if}

            <div class="flex flex-col gap-2 mt-2">
                <button
                    type="button"
                    class="btn btn-primary w-full min-h-12"
                    on:click={uploadItem}
                    disabled={!isDirty || !isNameValid || !isDescValid || uploading || deleting}
                >
                    <Save class="w-4 h-4" aria-hidden="true" />
                    Save Changes
                </button>
                <button
                    type="button"
                    class="btn btn-soft btn-error w-full min-h-11"
                    on:click={() => (showDeleteModal = true)}
                    disabled={uploading || deleting}
                >
                    <X class="w-4 h-4" aria-hidden="true" />
                    {deleting ? "Removing..." : "Remove Item"}
                </button>
            </div>
        {/if}

        <div class="flex flex-row justify-center">
            <span class="loading loading-dots loading-lg mt-2" class:hidden={!uploading && !deleting}></span>
        </div>

        <Modal bind:showModal={showDeleteModal}>
            <div slot="header">
                <h2 class="text-lg font-bold">Remove this item?</h2>
            </div>
            <p class="text-sm text-base-content/70 mb-5">
                This will permanently remove <strong>{itemName || "this item"}</strong> and its photo.
            </p>
            <div class="grid grid-cols-2 gap-2">
                <button type="button" class="btn btn-outline min-h-11" on:click={() => (showDeleteModal = false)}>
                    Cancel
                </button>
                <button type="button" class="btn btn-error min-h-11" on:click={confirmDeleteItem}>
                    Yes, Remove
                </button>
            </div>
        </Modal>
    </div>
</AuthCheck>
