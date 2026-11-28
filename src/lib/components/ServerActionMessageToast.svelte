<script lang="ts">
    import { X } from "@lucide/svelte";
    import { onDestroy } from "svelte";
    import { fade } from "svelte/transition";

    export let customMessage: string | null = null;

    let notificationVisible = false;
    let toastTimeout: ReturnType<typeof setTimeout> | undefined;
    let progress = 100;
    const duration = 4000;
    let progressInterval: ReturnType<typeof setInterval> | undefined;

    function stopTimers() {
        clearTimeout(toastTimeout);
        clearInterval(progressInterval);
    }

    function dismiss() {
        stopTimers();
        notificationVisible = false;
        customMessage = null;
    }

    $: if (customMessage) {
        stopTimers();
        notificationVisible = true;
        progress = 100;

        progressInterval = setInterval(() => {
            if (progress > 0) {
                progress = Math.max(0, progress - 100 / (duration / 40));
            } else {
                stopTimers();
                toastTimeout = setTimeout(() => {
                    notificationVisible = false;
                    customMessage = null;
                }, 10);
            }
        }, 40);
    }

    onDestroy(stopTimers);
</script>

{#if notificationVisible && customMessage}
    <div
        class="toast sm:toast-end toast-center w-full sm:w-96 z-50 pointer-events-none pb-[max(1rem,env(safe-area-inset-bottom))] px-3 sm:px-0"
        role="status"
        aria-live="polite"
    >
        <div class="alert alert-soft alert-error sm:w-96 w-full pointer-events-auto border border-error/30 shadow-lg flex items-center gap-3" transition:fade={{ duration: 200 }}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" class="stroke-current shrink-0 w-6 h-6" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <div class="flex-1 flex flex-col gap-1.5 min-w-0">
                <span class="text-sm">{customMessage}</span>
                <progress class="progress progress-error w-full" value={progress} max="100" aria-hidden="true"></progress>
            </div>
            <button
                type="button"
                class="btn btn-ghost btn-sm min-h-11 min-w-11 shrink-0"
                aria-label="Dismiss message"
                on:click={dismiss}
            >
                <X class="w-4 h-4" aria-hidden="true" />
            </button>
        </div>
    </div>
{/if}
