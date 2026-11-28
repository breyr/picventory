<script lang="ts">
    import { selectedFilterTagsStore, selectedNewItemTagsStore } from "$lib/customStores";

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
        <i class="fa-solid fa-plus" aria-hidden="true"></i>
    {:else}
        <i class="fa-solid fa-check" aria-hidden="true"></i>
    {/if}
    # {text}
</button>
