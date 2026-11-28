<script lang="ts">
    import { goto } from "$app/navigation";
    import { page } from "$app/state";
    import NotificationToast from "$lib/components/NotificationToast.svelte";
    import { notificationStore } from "$lib/customStores";
    import { auth, user, userData } from "$lib/firebase";
    import { Images, LogOut, Menu, Plus, Settings, Tag } from "@lucide/svelte";
    import { signOut } from "firebase/auth";
    import type { Snippet } from "svelte";
    import { fly } from "svelte/transition";

    let { children }: { children: Snippet } = $props();
    let avatarFailed = $state(false);
    let menuOpen = $state(false);
    let signingOut = $state(false);
    let dropdownEl: HTMLDivElement | undefined;

    const activeUsername = $derived($userData?.username ?? page.params.username ?? "");

    $effect(() => {
        if ($userData?.username && page.params.username && $userData.username !== page.params.username) {
            goto(`/${$userData.username}/items`);
        }
    });

    const currentRoute = $derived.by(() => {
        const routeId = page.route.id ?? "";
        if (routeId.includes("edit")) return "Edit Item";
        if (routeId.includes("add")) return "Add Item";
        const [, lastPart = ""] = routeId.split("/[username]");
        const label = lastPart.replace(/\//g, "");
        return label ? label.charAt(0).toUpperCase() + label.slice(1) : "Picventory";
    });

    const userInitial = $derived(
        (activeUsername[0] ?? $user?.displayName?.[0] ?? "?").toUpperCase(),
    );

    function handleWindowClick(event: MouseEvent) {
        if (menuOpen && dropdownEl && event.target instanceof Node && !dropdownEl.contains(event.target)) {
            menuOpen = false;
        }
    }

    function handleWindowKeydown(event: KeyboardEvent) {
        if (menuOpen && event.key === "Escape") {
            menuOpen = false;
        }
    }

    async function signOutSSR() {
        if (signingOut) return;
        signingOut = true;
        try {
            const res = await fetch("/api/signin", { method: "DELETE" });
            if (!res.ok) {
                throw new Error("Sign-out request failed");
            }
            await signOut(auth);
            menuOpen = false;
            await goto("/");
        } catch {
            notificationStore.set("Could not sign out. Please try again.");
        } finally {
            signingOut = false;
        }
    }
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

<!-- nav bar -->
<div class="flex-1 flex flex-col w-full" in:fly={{ x: "100%", duration: 250 }}>
    <header class="navbar bg-base-100 border-b border-base-300 px-3">
        <div class="navbar-start">
            <div class="relative" bind:this={dropdownEl}>
                <button
                    type="button"
                    class="btn btn-ghost btn-sm border border-base-300 min-h-11 gap-2 px-3"
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    onclick={() => (menuOpen = !menuOpen)}
                >
                    <Menu class="w-4 h-4" aria-hidden="true" />
                    <span>Menu</span>
                </button>
                {#if menuOpen}
                    <ul
                        role="menu"
                        class="menu absolute left-0 mt-2 z-30 p-2 shadow-lg rounded-box w-56 bg-base-200 border border-base-300 gap-1.5"
                    >
                        <li role="none">
                            <a
                                role="menuitem"
                                href={`/${activeUsername}/items`}
                                class="btn btn-ghost justify-start min-h-11 gap-3"
                                onclick={() => (menuOpen = false)}
                            >
                                <Images class="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>My Items</span>
                            </a>
                        </li>
                        <li role="none">
                            <a
                                role="menuitem"
                                href={`/${activeUsername}/tags`}
                                class="btn btn-ghost justify-start min-h-11 gap-3"
                                onclick={() => (menuOpen = false)}
                            >
                                <Tag class="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>My Tags</span>
                            </a>
                        </li>
                        <li role="none">
                            <a
                                role="menuitem"
                                href={`/${activeUsername}/items/add`}
                                class="btn btn-ghost justify-start min-h-11 gap-3"
                                onclick={() => (menuOpen = false)}
                            >
                                <Plus class="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>Add Item</span>
                            </a>
                        </li>
                        <li role="none">
                            <a
                                role="menuitem"
                                href={`/${activeUsername}/settings`}
                                class="btn btn-ghost justify-start min-h-11 gap-3"
                                onclick={() => (menuOpen = false)}
                            >
                                <Settings class="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>Settings</span>
                            </a>
                        </li>
                        <li role="none" class="border-t border-base-300 pt-2 mt-1">
                            <button
                                role="menuitem"
                                type="button"
                                class="btn btn-primary min-h-11 gap-2 w-full"
                                disabled={signingOut}
                                onclick={signOutSSR}
                            >
                                <LogOut class="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
                            </button>
                        </li>
                    </ul>
                {/if}
            </div>
        </div>
        <div class="navbar-center">
            <p class="font-bold text-base">{currentRoute}</p>
        </div>
        <div class="navbar-end gap-2">
            {#if $user?.photoURL && !avatarFailed}
                <div class="avatar">
                    <div class="w-9 rounded-full ring-1 ring-base-300">
                        <img
                            src={$user.photoURL}
                            alt={activeUsername || "Profile"}
                            referrerpolicy="no-referrer"
                            onerror={() => (avatarFailed = true)}
                        />
                    </div>
                </div>
            {:else}
                <div class="avatar avatar-placeholder">
                    <div class="bg-primary text-primary-content w-9 rounded-full">
                        <span class="text-sm font-bold">{userInitial}</span>
                    </div>
                </div>
            {/if}
            <span class="text-sm text-base-content/75 font-medium hidden sm:inline">@{activeUsername}</span>
        </div>
    </header>
    {@render children()}
    <NotificationToast />
</div>
