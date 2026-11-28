<script lang="ts">
    import { user } from "$lib/firebase";
</script>

{#if $user}
    <slot />
{:else}
    <div class="flex-1 flex flex-col justify-center items-center px-4 py-8 max-w-md w-full mx-auto gap-3">
        <p class="text-center text-sm text-base-content/75">
            You must be registered and logged in to access this page.
        </p>
        <a href="/" class="btn btn-primary w-full min-h-12">Log In</a>
        <a href="/register" class="btn btn-outline w-full min-h-12">Create Account</a>
    </div>
{/if}
