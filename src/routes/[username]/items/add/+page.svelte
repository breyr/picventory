<script lang="ts">
    import AuthCheck from "$lib/components/AuthCheck.svelte";
    import ClickableTag from "$lib/components/ClickableTag.svelte";
    import { notificationStore, selectedNewItemTagsStore } from "$lib/customStores";
    import { db, storage, user, userData } from "$lib/firebase";
    import { compressImage, INVALID_IMAGE_ERROR, isAllowedImageFile } from "$lib/imageCompression";
    import { ArrowLeft, Camera, Image as ImageIcon, RotateCcw, Save } from "@lucide/svelte";
    import { isValidItemDescription, isValidItemName, ITEM_DESC_ERROR, ITEM_NAME_ERROR } from "$lib/validation";
    import { collection, doc, setDoc } from "firebase/firestore";
    import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
    import { onDestroy } from "svelte";

    let newItemName = "";
    let newItemDesc = "";
    let newItemTags: string[] = [];
    let storedTags: string[] | undefined;
    let newItemPhoto: File | null = null;
    let imagePreview: string | null = null;
    let fileInput: HTMLInputElement;
    let uploading = false;

    $: isNameValid = isValidItemName(newItemName);
    $: isDescValid = isValidItemDescription(newItemDesc);
    $: isNameTouched = newItemName.length > 0;
    $: isDescTouched = newItemDesc.length > 0;

    $: storedTags = $userData?.tags;
    $: newItemTags = $selectedNewItemTagsStore;
    $: isDirty = newItemName.length > 0 || newItemDesc.length > 0 || newItemTags.length > 0 || newItemPhoto !== null;

    function updatePhotoPreview(file: File | null) {
        if (imagePreview) {
            URL.revokeObjectURL(imagePreview);
        }
        newItemPhoto = file;
        imagePreview = file ? URL.createObjectURL(file) : null;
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
        updatePhotoPreview(selected);
    }

    function resetFields() {
        newItemName = "";
        newItemDesc = "";
        selectedNewItemTagsStore.set([]);
        updatePhotoPreview(null);
        if (fileInput) {
            fileInput.value = "";
        }
    }

    onDestroy(() => {
        if (imagePreview) {
            URL.revokeObjectURL(imagePreview);
        }
        selectedNewItemTagsStore.set([]);
    });

    async function uploadItem() {
        if (!$user || !newItemPhoto || !isNameValid || !isDescValid || uploading) return;
        try {
            uploading = true;
            const { blob, extension, contentType } = await compressImage(newItemPhoto);
            const randomId = `${Date.now()}-${Math.random().toString(36).substring(2)}`;
            const storageRef = ref(storage, `users/${$user.uid}/${randomId}.${extension}`);
            const result = await uploadBytes(storageRef, blob, {
                contentType,
                cacheControl: 'public,max-age=31536000',
            });
            const url = await getDownloadURL(result.ref);

            const now = Date.now();
            const newItemRef = doc(collection(db, "items"));
            await setDoc(newItemRef, {
                name: newItemName,
                description: newItemDesc,
                photoURL: url,
                tags: newItemTags,
                uid: $user.uid,
                createdAt: now,
                updatedAt: now,
            });

            resetFields();
            notificationStore.set("Item saved");
        } catch {
            notificationStore.set("Error saving item, please try again");
        } finally {
            uploading = false;
        }
    }
</script>

<AuthCheck>
    <main class="flex-1 flex flex-col px-4 py-4 sm:w-2/3 max-w-xl w-full sm:mx-auto gap-3">
        <a href={`/${$userData?.username}/items`} class="btn btn-ghost btn-sm self-start px-1 text-primary min-h-11">
            <ArrowLeft class="w-4 h-4" aria-hidden="true" /> Back to Items
        </a>

        <div class="border-2 border-dashed border-base-300 rounded-box p-4 bg-base-200/40 flex flex-col items-center gap-3">
            <div class="w-full flex items-center justify-between">
                <span class="text-sm font-semibold">Photo</span>
                <span class="badge badge-soft badge-sm">Required</span>
            </div>
            {#if imagePreview}
                <div class="h-44 w-44 rounded-box overflow-hidden border border-base-300 bg-base-100">
                    <img src={imagePreview} alt="preview" class="w-full h-full object-cover" />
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
                disabled={uploading}
            >
                <Camera class="w-4 h-4" aria-hidden="true" />
                {imagePreview ? "Change Photo" : "Take or Choose Photo"}
            </button>
        </div>

        <fieldset class="fieldset w-full">
            <legend class="fieldset-legend text-sm font-semibold w-full flex justify-between">
                <span>Item Name</span>
                <span class="badge badge-soft badge-sm">Required</span>
            </legend>
            <input
                type="text"
                class="input w-full min-h-12 text-base"
                class:input-success={isNameValid && isNameTouched}
                class:input-error={!isNameValid && isNameTouched}
                placeholder="Item name"
                bind:value={newItemName}
                disabled={uploading}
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
                bind:value={newItemDesc}
                disabled={uploading}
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

        <div class="flex flex-col gap-2 mt-2">
            <button
                type="button"
                class="btn btn-primary w-full min-h-12"
                on:click={uploadItem}
                disabled={!isDirty || !isNameValid || !isDescValid || !newItemPhoto || uploading}
            >
                <Save class="w-4 h-4" aria-hidden="true" />
                Save Item
            </button>
            {#if isDirty}
                <button type="button" class="btn btn-outline w-full min-h-11" on:click={resetFields} disabled={uploading}>
                    <RotateCcw class="w-4 h-4" aria-hidden="true" />
                    Restart
                </button>
            {/if}
        </div>

        <div class="flex flex-row justify-center">
            <span class="loading loading-dots loading-lg mt-2" class:hidden={!uploading}></span>
        </div>
    </main>
</AuthCheck>
