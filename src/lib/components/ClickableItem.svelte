<script lang="ts">
    import { page } from '$app/state';
    import type { UserItem } from '$lib/customtypes';
    import { formatTimestamp } from '$lib/formatDate';
    import { userData } from '$lib/firebase';
    import { Image as ImageIcon } from '@lucide/svelte';
    import { onMount } from 'svelte';

    export let item: { id: string; data: UserItem };

    let itemContainer: HTMLAnchorElement;
    let blurredImg: HTMLImageElement;
    let img: HTMLImageElement;
    let imgLoaded = false;
    let imgError = false;

    const ioOptions = {
        root: null,
        rootMargin: "200px",
        threshold: 0.01,
    };

    const imgSrc = item.data.photoURL;
    $: username = $userData?.username ?? page.params.username ?? '';
    $: showDescription = $userData?.settings?.showDescriptionOnCards ?? true;
    $: showTags = $userData?.settings?.showTagsOnCards ?? true;
    $: showTimestamps = $userData?.settings?.showTimestampsOnCards ?? false;
    $: addedLabel = formatTimestamp(item.data.createdAt, false);
    $: updatedLabel = formatTimestamp(item.data.updatedAt, false);

    const loadImages = () => {
        if (!imgSrc) {
            imgError = true;
            imgLoaded = true;
            return;
        }
        blurredImg.src = imgSrc;
        img.src = imgSrc;
        img.onload = () => {
            imgLoaded = true;
        };
        img.onerror = () => {
            imgError = true;
            imgLoaded = true;
        };
    };

    function rememberSelectedItem() {
        try {
            globalThis.sessionStorage?.setItem('picventory-last-item-id', item.id);
        } catch {
            // Ignore storage errors in restricted browsing modes
        }
    }

    onMount(() => {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    loadImages();
                    obs.unobserve(entry.target);
                }
            });
        }, ioOptions);

        if (itemContainer) {
            observer.observe(itemContainer);
        }

        return () => observer.disconnect();
    });
</script>

<style>
    .fade-in {
        opacity: 0;
        transition: opacity 0.3s ease-in;
    }

    .fade-in.loaded {
        opacity: 1;
    }

    @media (prefers-reduced-motion: reduce) {
        .fade-in {
            transition: none;
        }
    }
</style>

<a
    href={`/${username}/items/edit/${item.id}`}
    bind:this={itemContainer}
    on:click={rememberSelectedItem}
    class="block w-full h-full"
>
    <div class="card bg-base-200 border border-base-300 shadow-sm hover:shadow-md transition-all duration-200 w-full h-full overflow-hidden flex flex-col">
        <figure class="h-48 w-full relative overflow-hidden shrink-0 isolate bg-base-300/50">
            <img alt="" aria-hidden="true" class="absolute inset-0 w-full h-full object-cover blur-sm scale-105" class:hidden={imgError} bind:this={blurredImg} />
            <img alt="" class="w-3/4 h-3/4 object-contain absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 fade-in" class:hidden={imgError} bind:this={img} class:loaded={imgLoaded} />
            {#if !imgLoaded}
                <div class="absolute inset-0 z-10 skeleton motion-reduce:animate-none"></div>
            {:else if imgError}
                <div class="absolute inset-0 z-10 flex items-center justify-center text-base-content/40">
                    <ImageIcon class="w-10 h-10" aria-hidden="true" />
                </div>
            {/if}
        </figure>
        <div class="card-body p-4 gap-2 flex-1 flex flex-col">
            <div class="flex items-center justify-between gap-2 min-w-0">
                <h2 class="card-title text-lg font-bold truncate min-w-0">{item.data.name}</h2>
                <span class="text-xs font-medium text-base-content/75 shrink-0">Tap to edit <span aria-hidden="true">›</span></span>
            </div>
            {#if showDescription && item.data.description}
                <p class="text-sm text-base-content/75 line-clamp-2">{item.data.description}</p>
            {/if}
            {#if (showTags && item.data.tags.length > 0) || (showTimestamps && (addedLabel || updatedLabel))}
                <div class="mt-auto pt-2 flex flex-col gap-2">
                    {#if showTags && item.data.tags.length > 0}
                        <div class="flex flex-wrap gap-1.5">
                            {#each item.data.tags as tag}
                                <span class="badge badge-primary font-semibold"># {tag}</span>
                            {/each}
                        </div>
                    {/if}
                    {#if showTimestamps && (addedLabel || updatedLabel)}
                        <div class="text-xs text-base-content/75 flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1.5 border-t border-base-300">
                            {#if addedLabel}
                                <span>Added {addedLabel}</span>
                            {/if}
                            {#if addedLabel && updatedLabel && updatedLabel !== addedLabel}
                                <span aria-hidden="true">·</span>
                            {/if}
                            {#if updatedLabel && updatedLabel !== addedLabel}
                                <span>Updated {updatedLabel}</span>
                            {/if}
                        </div>
                    {/if}
                </div>
            {/if}
        </div>
    </div>
</a>
