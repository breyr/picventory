<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AnimatedRoute from '$lib/components/AnimatedRoute.svelte';
	import { notificationStore } from '$lib/customStores';
	import { user, userData } from '$lib/firebase';

    // if a signed in and registered user tries to access any pages in this route, redirect to their items
    $: if ($user && $userData?.registrationComplete) {
        if (!page.route.id?.includes("tags")) {
            notificationStore.set('You completed registration already.');
        }
        goto(`/${$userData?.username}/items`);
    }
</script>

<div class="flex-1 flex flex-col justify-between px-4 py-6 max-w-md w-full mx-auto gap-6">
    <AnimatedRoute>
        <slot />
    </AnimatedRoute>
    <ul class="steps w-full text-xs sm:text-sm">
        <li class="step step-primary">Register</li>
        <li class="step" class:step-primary={Boolean(page.route.id?.match(/username|tags/))}>Choose Username</li>
        <li class="step" class:step-primary={Boolean(page.route.id?.includes("tags"))}>Select Tags</li>
    </ul>
</div>
