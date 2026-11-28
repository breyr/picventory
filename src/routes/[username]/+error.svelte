<script lang="ts">
    import { page } from '$app/state';
    import { userData } from '$lib/firebase';

    $: fallbackPath = $userData?.username ? `/${$userData.username}/items` : '/';
</script>

<main class="flex-1 flex justify-center items-center px-4 py-8">
    <div class="bg-base-200 border border-base-300 rounded-box p-6 max-w-md w-full text-center flex flex-col items-center gap-3">
        <h1 class="text-2xl font-bold text-error">
            {page.status}: {page.error?.message ?? 'Something went wrong'}
        </h1>
        <p class="text-sm text-base-content/75">
            We couldn't load this page.
        </p>
        <a href={fallbackPath} class="btn btn-primary min-h-11 mt-1">
            {$userData?.username ? 'Back to Items' : 'Go Home'}
        </a>
    </div>
</main>
