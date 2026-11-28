<script lang="ts">
    import { notificationStore } from "$lib/customStores";
    import { X } from "@lucide/svelte";
    import { onDestroy } from "svelte";
    import { fade } from "svelte/transition";

    let toastTimeout: ReturnType<typeof setTimeout> | undefined;

    $: if ($notificationStore) {
        clearTimeout(toastTimeout);
        const isError = /error|could not|failed/i.test($notificationStore);
        toastTimeout = setTimeout(() => {
            notificationStore.set(null);
        }, isError ? 5000 : 3000);
    }

    onDestroy(() => {
        clearTimeout(toastTimeout);
    });

    function dismiss() {
        clearTimeout(toastTimeout);
        notificationStore.set(null);
    }
</script>

{#if $notificationStore}
    <div
        class="toast sm:toast-end toast-center w-full sm:w-96 z-50 pointer-events-none pb-[max(1rem,env(safe-area-inset-bottom))] px-3 sm:px-0"
        role="status"
        aria-live="polite"
    >
        <div class="alert sm:w-96 w-full pointer-events-auto border border-base-300 shadow-lg flex items-center gap-3" transition:fade={{ duration: 200 }}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" class="stroke-info shrink-0 w-6 h-6" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <span class="flex-1 text-sm">{$notificationStore}</span>
            <button
                type="button"
                class="btn btn-ghost btn-sm min-h-11 min-w-11 shrink-0"
                aria-label="Dismiss notification"
                on:click={dismiss}
            >
                <X class="w-4 h-4" aria-hidden="true" />
            </button>
        </div>
    </div>
{/if}
