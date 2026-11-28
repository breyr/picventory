<script lang="ts">
	import { applyTheme } from "$lib/theme";
	import { user, userData } from "$lib/firebase";
	import { onMount, type Snippet } from "svelte";
	import "../app.css";

	let { children }: { children: Snippet } = $props();

	onMount(() => {
		const unsubUser = user.subscribe(() => {});
		const unsubData = userData.subscribe((data) => {
			if (data?.settings?.theme) {
				applyTheme(data.settings.theme);
			}
		});
		return () => {
			unsubUser();
			unsubData();
		};
	});
</script>

<div class="flex min-h-dvh overflow-x-clip">
	{@render children()}
</div>
