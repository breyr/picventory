<script lang="ts">
    import { page } from '$app/state';
    import AuthCheck from '$lib/components/AuthCheck.svelte';
    import ClickableItem from '$lib/components/ClickableItem.svelte';
    import ClickableTag from '$lib/components/ClickableTag.svelte';
    import Modal from '$lib/components/Modal.svelte';
    import { selectedFilterTagsStore } from '$lib/customStores';
    import type { UserItem } from '$lib/customtypes';
    import { userData, userItems } from '$lib/firebase';
    import { sortItems } from '$lib/sortItems';
    import { ArrowRight, Filter, Plus, X } from '@lucide/svelte';
    import { computeVisibleWindow, getColumnCount } from '$lib/virtualization';
    import { onMount, tick } from 'svelte';

    let showModal = false;
    let searchTerm = "";
    let storedTags: string[] | undefined;
    let selectedTags: string[] = [];
    let storedItems: { id: string; data: UserItem }[] | null;
    let filteredItems: { id: string; data: UserItem }[] = [];
    let filteredItemsLength = 0;

    let gridContainer: HTMLDivElement | undefined;
    let stickyBar: HTMLDivElement | undefined;
    let scrollY = 0;
    let viewportHeight = 800;
    let viewportWidth = 390;
    let containerTop = 160;
    let measuredRowHeight = 350;
    let restoredLastItem = false;
    let previousQueryKey = '';

    const LAST_ITEM_STORAGE_KEY = 'picventory-last-item-id';

    function updateMeasurements() {
        scrollY = globalThis.window?.scrollY ?? 0;
        viewportHeight = globalThis.window?.innerHeight ?? 800;
        viewportWidth = globalThis.window?.innerWidth ?? 390;
        if (gridContainer) {
            const rect = gridContainer.getBoundingClientRect();
            containerTop = rect.top + scrollY;
            const firstCard = gridContainer.querySelector('[data-item-card]');
            if (firstCard instanceof HTMLElement && firstCard.offsetHeight > 0) {
                measuredRowHeight = firstCard.offsetHeight;
            }
        }
    }

    async function restoreLastItemScroll(items: { id: string; data: UserItem }[]) {
        if (restoredLastItem || !globalThis.window || items.length === 0) return;
        restoredLastItem = true;

        let lastId: string | null = null;
        try {
            lastId = globalThis.sessionStorage?.getItem(LAST_ITEM_STORAGE_KEY) ?? null;
            if (lastId) {
                globalThis.sessionStorage?.removeItem(LAST_ITEM_STORAGE_KEY);
            }
        } catch {
            return;
        }
        if (!lastId) return;

        const index = items.findIndex((item) => item.id === lastId);
        if (index < 0) return;

        await tick();
        updateMeasurements();
        const columns = getColumnCount(viewportWidth);
        const row = Math.floor(index / columns);
        const stickyOffset = stickyBar ? Math.ceil(stickyBar.getBoundingClientRect().height) + 56 + 12 : 128;
        const targetScrollY = Math.max(0, containerTop + row * (measuredRowHeight + 16) - stickyOffset);
        scrollY = targetScrollY;
        await tick();
        globalThis.window.scrollTo({ top: targetScrollY, behavior: 'instant' });
    }

    onMount(() => {
        updateMeasurements();
    });

    $: activeUsername = $userData?.username ?? page.params.username ?? '';
    $: storedItems = $userItems;
    $: loading = storedItems === null;
    $: storedTags = $userData?.tags;
    $: selectedTags = $selectedFilterTagsStore;
    $: itemSortOrder = $userData?.settings?.itemSortOrder ?? 'newest';
    $: {
        const matching = storedItems?.filter(item =>
            item.data.name.toLocaleLowerCase().includes(searchTerm.toLowerCase())
            &&
            (selectedTags.length === 0 || item.data.tags.some(tag => selectedTags.includes(tag)))
        ) ?? [];
        filteredItems = sortItems(matching, itemSortOrder);
        filteredItemsLength = filteredItems.length;
    }

    $: {
        const queryKey = `${searchTerm}|${selectedTags.join(',')}`;
        if (previousQueryKey && previousQueryKey !== queryKey && globalThis.window) {
            scrollY = 0;
            globalThis.window.scrollTo({ top: 0, behavior: 'instant' });
            tick().then(updateMeasurements);
        }
        previousQueryKey = queryKey;
    }

    $: virtualWindow = computeVisibleWindow({
        totalItems: filteredItemsLength,
        scrollY,
        viewportHeight,
        viewportWidth,
        containerTop,
        rowHeight: measuredRowHeight,
        rowGap: 16,
        overscanRows: 2,
    });
    $: visibleItems = filteredItems.slice(virtualWindow.startIndex, virtualWindow.endIndex);
    $: if (filteredItems.length > 0 && gridContainer) {
        restoreLastItemScroll(filteredItems);
    }

    function removeFilterTag(tagToRemove: string) {
        selectedFilterTagsStore.set(selectedTags.filter(t => t !== tagToRemove));
    }
</script>

<svelte:window on:scroll={updateMeasurements} on:resize={updateMeasurements} />

<AuthCheck>
    <main class="flex-1 px-4 pb-6 sm:w-4/5 max-w-5xl w-full sm:mx-auto flex flex-col gap-3">
        <div bind:this={stickyBar} class="sticky top-14 z-20 bg-base-100/95 backdrop-blur-sm border-b border-base-300 -mx-4 px-4 py-2">
            <div class="flex items-center gap-2">
                <label class="input flex-1 min-w-0 min-h-11 flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="w-4 h-4 opacity-70 shrink-0" aria-hidden="true"><path fill-rule="evenodd" d="M9.965 11.026a5 5 0 1 1 1.06-1.06l2.755 2.754a.75.75 0 1 1-1.06 1.06l-2.755-2.754ZM10.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z" clip-rule="evenodd" /></svg>
                    <input type="text" class="grow min-w-0 text-base" placeholder="Search..." aria-label="Search items" bind:value={searchTerm}/>
                    {#if searchTerm}
                        <button
                            type="button"
                            class="btn btn-ghost btn-xs min-h-8 min-w-8 px-1.5"
                            aria-label="Clear search"
                            on:click={() => (searchTerm = "")}
                        >
                            <X class="w-4 h-4" aria-hidden="true" />
                        </button>
                    {/if}
                </label>
                <a class="btn btn-primary min-h-11 min-w-11 px-3 shrink-0" aria-label="Add item" href={`/${activeUsername}/items/add`}>
                    <Plus class="w-4 h-4" aria-hidden="true" />
                    <span class="hidden sm:inline">Add</span>
                </a>
                <button type="button" class="btn btn-soft min-h-11 min-w-11 px-3 shrink-0" aria-label="Filter items by tag" on:click={() => showModal = true}>
                    <Filter class="w-4 h-4" aria-hidden="true" />
                    <span class="hidden sm:inline">Filter</span>
                    {#if selectedTags.length > 0}
                        <span class="badge badge-primary badge-sm">{selectedTags.length}</span>
                    {/if}
                </button>
            </div>
        </div>

        {#if selectedTags.length > 0}
            <div class="flex flex-wrap items-center justify-between gap-2 bg-base-200 border border-base-300 rounded-box px-3 py-2">
                <div class="flex flex-wrap items-center gap-1.5">
                    {#each selectedTags as tag}
                        <button
                            type="button"
                            class="btn btn-primary btn-sm min-h-11 gap-1.5"
                            aria-label={`Remove ${tag} filter`}
                            on:click={() => removeFilterTag(tag)}
                        >
                            <span># {tag}</span>
                            <X class="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                    {/each}
                </div>
                <button type="button" class="btn btn-ghost btn-sm min-h-11 text-error font-semibold" on:click={() => selectedFilterTagsStore.set([])}>
                    Clear filter
                </button>
            </div>
        {/if}

        {#if loading}
            <div class="flex flex-row justify-center py-8" role="status" aria-label="Loading items">
                <span class="loading loading-dots loading-md mx-auto"></span>
            </div>
        {:else if filteredItemsLength === 0}
            <div class="text-center py-8 flex flex-col gap-2 items-center max-w-full px-2">
                {#if searchTerm && selectedTags.length > 0}
                    <p class="max-w-full">No items matching search: <span class="font-semibold text-primary inline-block max-w-52 truncate align-bottom">{searchTerm}</span></p>
                    <p class="max-w-full">No items matching tag(s): <span class="font-semibold text-primary break-words">{selectedTags.join(', ')}</span></p>
                {:else if selectedTags.length > 0 && !searchTerm}
                    <p class="max-w-full">No items matching tag(s): <span class="font-semibold text-primary break-words">{selectedTags.join(', ')}</span></p>
                {:else if searchTerm && selectedTags.length == 0}
                    <p class="max-w-full">No items matching search: <span class="font-semibold text-primary inline-block max-w-52 truncate align-bottom">{searchTerm}</span></p>
                {:else}
                    <p class="text-base-content/75">You have no items stored yet.</p>
                    <a href={`/${activeUsername}/items/add`} class="btn btn-primary min-h-11 mt-2">
                        Add your first item <ArrowRight class="w-4 h-4" aria-hidden="true" />
                    </a>
                {/if}
            </div>
        {:else}
            <div
                bind:this={gridContainer}
                style="padding-top: {virtualWindow.paddingTop}px; padding-bottom: {virtualWindow.paddingBottom}px;"
            >
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {#each visibleItems as item (item.id)}
                        <div data-item-card>
                            <ClickableItem {item} />
                        </div>
                    {/each}
                </div>
            </div>
        {/if}

        <!-- filter by selecting tags modal -->
        <Modal bind:showModal ariaLabel="Filter by Tags">
            <div slot="header" class="flex items-center justify-between gap-2">
                <h2 class="text-lg font-bold">Filter by Tags</h2>
                <div class="flex items-center gap-1">
                    {#if selectedTags.length > 0}
                        <button type="button" class="btn btn-ghost btn-sm min-h-11 text-error font-semibold" on:click={() => selectedFilterTagsStore.set([])}>
                            Clear all
                        </button>
                    {/if}
                    <button
                        type="button"
                        class="btn btn-ghost btn-sm min-h-11 min-w-11"
                        aria-label="Close filter dialog"
                        on:click={() => (showModal = false)}
                    >
                        <X class="w-5 h-5" aria-hidden="true" />
                    </button>
                </div>
            </div>
            {#if storedTags}
                <div class="flex flex-wrap gap-2 mb-6">
                    {#each storedTags as tag}
                        <ClickableTag text={tag} storeName="filter" />
                    {/each}
                </div>
            {/if}
            <button type="button" class="btn btn-primary w-full min-h-12" on:click={() => showModal = false}>
                Show {filteredItemsLength} Matching {filteredItemsLength === 1 ? 'Item' : 'Items'}
            </button>
        </Modal>
    </main>
</AuthCheck>
