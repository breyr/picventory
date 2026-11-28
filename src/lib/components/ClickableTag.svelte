<script lang="ts">
    import { selectedFilterTagsStore, selectedNewItemTagsStore } from "$lib/customStores";
    import { Check, Plus } from "@lucide/svelte";

    export let text: string;
    export let storeName: "filter" | "new item";

    let thisTagSelected = false;
    let selected: string[] | [];

    let store = storeName === 'filter' ? selectedFilterTagsStore : selectedNewItemTagsStore;

    $: {
        selected = $store;
        thisTagSelected = selected.includes(text);
    }

    function handleClick() {
        thisTagSelected = !thisTagSelected;
        if (thisTagSelected) {
            store.set([...selected, text]);
        } else {
            store.set(selected.filter(tag => tag !== text));
        }
    }
</script>

<button
    type="button"
    class="btn min-h-11"
    class:btn-neutral={thisTagSelected}
    class:btn-outline={!thisTagSelected}
    aria-pressed={thisTagSelected}
    on:click={handleClick}
>
    {#if !thisTagSelected}
        <Plus class="w-4 h-4" aria-hidden="true" />
    {:else}
        <Check class="w-4 h-4" aria-hidden="true" />
    {/if}
    # {text}
</button>
