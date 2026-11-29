<script lang="ts">
    import { goto } from "$app/navigation";
    import { page } from "$app/state";
    import NotificationToast from "$lib/components/NotificationToast.svelte";
    import { notificationStore } from "$lib/customStores";
    import { auth, user, userData, userItems } from "$lib/firebase";
    import { ArrowUp, Images, LogOut, Menu, Plus, Settings, Tag, X } from "@lucide/svelte";
    import { signOut } from "firebase/auth";
    import type { Snippet } from "svelte";
    import { fly } from "svelte/transition";

    let { children }: { children: Snippet } = $props();
    let avatarFailed = $state(false);
    let drawerOpen = $state(false);
    let signingOut = $state(false);
    let scrollY = $state(0);

    const activeUsername = $derived($userData?.username ?? page.params.username ?? "");

    // Keep the userItems listener active across [username] routes so navigating
    // between the item list and edit/add pages doesn't re-fetch the collection.
    $effect(() => {
        return userItems.subscribe(() => {});
    });

    $effect(() => {
        if ($userData?.username && page.params.username && $userData.username !== page.params.username) {
            goto(`/${$userData.username}/items`);
        }
    });

    const routeId = $derived(page.route.id ?? "");

    const currentRoute = $derived.by(() => {
        if (routeId.includes("edit")) return "Edit Item";
        if (routeId.includes("add")) return "Add Item";
        const [, lastPart = ""] = routeId.split("/[username]");
        const label = lastPart.replace(/\//g, "");
        return label ? label.charAt(0).toUpperCase() + label.slice(1) : "Picventory";
    });

    const userInitial = $derived(
        (activeUsername[0] ?? $user?.displayName?.[0] ?? "?").toUpperCase(),
    );

    const navItems = $derived([
        {
            label: "My Items",
            href: `/${activeUsername}/items`,
            icon: Images,
            active: routeId === "/[username]/items" || routeId.includes("/items/edit"),
        },
        {
            label: "My Tags",
            href: `/${activeUsername}/tags`,
            icon: Tag,
            active: routeId === "/[username]/tags",
        },
        {
            label: "Add Item",
            href: `/${activeUsername}/items/add`,
            icon: Plus,
            active: routeId === "/[username]/items/add",
        },
        {
            label: "Settings",
            href: `/${activeUsername}/settings`,
            icon: Settings,
            active: routeId === "/[username]/settings",
        },
    ]);

    function handleWindowKeydown(event: KeyboardEvent) {
        if (drawerOpen && event.key === "Escape") {
            drawerOpen = false;
        }
    }

    function scrollToTop() {
        const reducedMotion = globalThis.window?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
        globalThis.window?.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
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
            drawerOpen = false;
            await goto("/");
        } catch {
            notificationStore.set("Could not sign out. Please try again.");
        } finally {
            signingOut = false;
        }
    }
</script>

<svelte:window bind:scrollY={scrollY} onkeydown={handleWindowKeydown} />

<div class="drawer lg:drawer-open flex-1 w-full" in:fly={{ x: "100%", duration: 250 }}>
    <input id="app-drawer" type="checkbox" class="drawer-toggle" bind:checked={drawerOpen} />

    <div class="drawer-content flex flex-col min-w-0">
        <header class="navbar sticky top-0 z-30 min-h-14 h-14 bg-base-100/95 backdrop-blur-sm border-b border-base-300 px-3">
            <div class="navbar-start">
                <label
                    for="app-drawer"
                    class="btn btn-ghost btn-square min-h-11 min-w-11 lg:hidden"
                    aria-label="Open navigation menu"
                >
                    <Menu class="w-5 h-5" aria-hidden="true" />
                </label>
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
        {#if routeId === "/[username]/items" && scrollY > 180}
            <button
                type="button"
                class="btn btn-circle btn-primary shadow-lg fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 min-h-12 min-w-12"
                aria-label="Scroll to top"
                onclick={scrollToTop}
            >
                <ArrowUp class="w-5 h-5" aria-hidden="true" />
            </button>
        {/if}
        <NotificationToast />
    </div>

    <aside class="drawer-side z-40">
        <label for="app-drawer" aria-label="Close navigation menu" class="drawer-overlay"></label>
        <div class="w-64 min-h-full bg-base-200 border-r border-base-300 p-4 flex flex-col justify-between gap-4">
            <div class="flex flex-col gap-4">
                <div class="flex items-center justify-between px-1">
                    <a
                        href={`/${activeUsername}/items`}
                        class="text-lg font-bold tracking-tight"
                        onclick={() => (drawerOpen = false)}
                    >
                        Picventory
                    </a>
                    <button
                        type="button"
                        class="btn btn-ghost btn-sm btn-square min-h-11 min-w-11 lg:hidden"
                        aria-label="Close navigation menu"
                        onclick={() => (drawerOpen = false)}
                    >
                        <X class="w-5 h-5" aria-hidden="true" />
                    </button>
                </div>

                <nav aria-label="Primary navigation">
                    <ul class="flex flex-col gap-1.5">
                        {#each navItems as item (item.href)}
                            {@const Icon = item.icon}
                            <li>
                                <a
                                    href={item.href}
                                    class="btn justify-start min-h-11 gap-3 w-full"
                                    class:btn-primary={item.active}
                                    class:btn-ghost={!item.active}
                                    aria-current={item.active ? "page" : undefined}
                                    onclick={() => (drawerOpen = false)}
                                >
                                    <Icon class="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>{item.label}</span>
                                </a>
                            </li>
                        {/each}
                    </ul>
                </nav>
            </div>

            <div class="border-t border-base-300 pt-3">
                <button
                    type="button"
                    class="btn btn-soft btn-error min-h-11 gap-2 w-full"
                    disabled={signingOut}
                    onclick={signOutSSR}
                >
                    <LogOut class="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
                </button>
            </div>
        </div>
    </aside>
</div>
