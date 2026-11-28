<script lang="ts">
    import { page } from "$app/state";
    import AuthCheck from "$lib/components/AuthCheck.svelte";
    import { notificationStore } from "$lib/customStores";
    import type { ItemSortOrder, ThemePreference, UserSettings } from "$lib/customtypes";
    import { db, user, userData } from "$lib/firebase";
    import { applyTheme } from "$lib/theme";
    import { AlignLeft, ArrowDownAZ, ArrowLeft, Calendar, Check, Clock, Contrast, Image as ImageIcon, Moon, Sun, Tag } from "@lucide/svelte";
    import { doc, updateDoc } from "firebase/firestore";

    let saving = false;

    $: activeUsername = $userData?.username ?? page.params.username ?? "";
    $: settings = {
        showDescriptionOnCards: $userData?.settings?.showDescriptionOnCards ?? true,
        showTagsOnCards: $userData?.settings?.showTagsOnCards ?? true,
        showTimestampsOnCards: $userData?.settings?.showTimestampsOnCards ?? false,
        theme: $userData?.settings?.theme ?? "system",
        itemSortOrder: $userData?.settings?.itemSortOrder ?? "newest",
    } satisfies UserSettings;

    async function saveSettings(nextSettings: UserSettings, onRevert?: () => void) {
        if (!$user || saving) return;
        try {
            saving = true;
            await updateDoc(doc(db, "users", $user.uid), {
                settings: nextSettings,
            });
            notificationStore.set("Settings saved");
        } catch {
            onRevert?.();
            notificationStore.set("Could not save settings, please try again");
        } finally {
            saving = false;
        }
    }

    async function toggleSetting(key: "showDescriptionOnCards" | "showTagsOnCards" | "showTimestampsOnCards") {
        await saveSettings({ ...settings, [key]: !settings[key] });
    }

    async function selectTheme(theme: ThemePreference) {
        const previousTheme = settings.theme;
        applyTheme(theme);
        await saveSettings({ ...settings, theme }, () => applyTheme(previousTheme));
    }

    async function selectSortOrder(itemSortOrder: ItemSortOrder) {
        await saveSettings({ ...settings, itemSortOrder });
    }
</script>

<AuthCheck>
    <main class="flex-1 flex flex-col px-4 py-4 max-w-4xl w-full mx-auto gap-4">
        <div class="flex items-center justify-between">
            <a href={`/${activeUsername}/items`} class="btn btn-ghost btn-sm self-start px-1 text-primary min-h-11">
                <ArrowLeft class="w-4 h-4" aria-hidden="true" /> Back to Items
            </a>
            {#if saving}
                <span class="text-xs text-base-content/70 font-medium" role="status">Saving...</span>
            {/if}
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
            <div class="lg:col-span-3 flex flex-col gap-4">
                <section class="bg-base-200 border border-base-300 rounded-box p-3.5 flex flex-col gap-3">
                    <div class="flex flex-col gap-1.5">
                        <span id="theme-group-label" class="text-sm font-bold">Theme</span>
                        <div class="grid grid-cols-3 gap-2" role="group" aria-labelledby="theme-group-label">
                            <button
                                type="button"
                                class="btn min-h-11 gap-1.5"
                                class:btn-primary={settings.theme === "system"}
                                class:btn-outline={settings.theme !== "system"}
                                aria-pressed={settings.theme === "system"}
                                on:click={() => selectTheme("system")}
                            >
                                <Contrast class="w-4 h-4" aria-hidden="true" />
                                <span>System</span>
                            </button>
                            <button
                                type="button"
                                class="btn min-h-11 gap-1.5"
                                class:btn-primary={settings.theme === "light"}
                                class:btn-outline={settings.theme !== "light"}
                                aria-pressed={settings.theme === "light"}
                                on:click={() => selectTheme("light")}
                            >
                                <Sun class="w-4 h-4" aria-hidden="true" />
                                <span>Light</span>
                            </button>
                            <button
                                type="button"
                                class="btn min-h-11 gap-1.5"
                                class:btn-primary={settings.theme === "dark"}
                                class:btn-outline={settings.theme !== "dark"}
                                aria-pressed={settings.theme === "dark"}
                                on:click={() => selectTheme("dark")}
                            >
                                <Moon class="w-4 h-4" aria-hidden="true" />
                                <span>Dark</span>
                            </button>
                        </div>
                    </div>

                    <div class="border-t border-base-300 pt-3 flex flex-col gap-1.5">
                        <span id="sort-group-label" class="text-sm font-bold">Item Order</span>
                        <div class="grid grid-cols-2 gap-2" role="group" aria-labelledby="sort-group-label">
                            <button
                                type="button"
                                class="btn min-h-11 gap-1.5"
                                class:btn-primary={settings.itemSortOrder === "newest"}
                                class:btn-outline={settings.itemSortOrder !== "newest"}
                                aria-pressed={settings.itemSortOrder === "newest"}
                                on:click={() => selectSortOrder("newest")}
                            >
                                <Clock class="w-4 h-4" aria-hidden="true" />
                                <span>Newest First</span>
                            </button>
                            <button
                                type="button"
                                class="btn min-h-11 gap-1.5"
                                class:btn-primary={settings.itemSortOrder === "alphabetical"}
                                class:btn-outline={settings.itemSortOrder !== "alphabetical"}
                                aria-pressed={settings.itemSortOrder === "alphabetical"}
                                on:click={() => selectSortOrder("alphabetical")}
                            >
                                <ArrowDownAZ class="w-4 h-4" aria-hidden="true" />
                                <span>A–Z</span>
                            </button>
                        </div>
                    </div>
                </section>

                <section class="bg-base-200 border border-base-300 rounded-box divide-y divide-base-300">
                    <div class="px-3.5 py-2.5">
                        <span class="text-sm font-bold">Item Card Display</span>
                    </div>

                    <div class="flex items-center justify-between gap-3 px-3.5 py-3">
                        <div class="flex items-center gap-3">
                            <AlignLeft class="w-4 h-4 text-base-content/70 shrink-0" aria-hidden="true" />
                            <div class="flex flex-col">
                                <span class="font-semibold text-sm">Descriptions</span>
                                <span class="text-xs text-base-content/75">Item notes under the title</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={settings.showDescriptionOnCards}
                            aria-label="Show descriptions on item cards"
                            class="btn btn-sm min-h-11 min-w-24 shrink-0"
                            class:btn-primary={settings.showDescriptionOnCards}
                            class:btn-outline={!settings.showDescriptionOnCards}
                            on:click={() => toggleSetting("showDescriptionOnCards")}
                        >
                            {#if settings.showDescriptionOnCards}
                                <Check class="w-4 h-4" aria-hidden="true" /> Shown
                            {:else}
                                Hidden
                            {/if}
                        </button>
                    </div>

                    <div class="flex items-center justify-between gap-3 px-3.5 py-3">
                        <div class="flex items-center gap-3">
                            <Tag class="w-4 h-4 text-base-content/70 shrink-0" aria-hidden="true" />
                            <div class="flex flex-col">
                                <span class="font-semibold text-sm">Tags</span>
                                <span class="text-xs text-base-content/75">Tag badges on each card</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={settings.showTagsOnCards}
                            aria-label="Show tags on item cards"
                            class="btn btn-sm min-h-11 min-w-24 shrink-0"
                            class:btn-primary={settings.showTagsOnCards}
                            class:btn-outline={!settings.showTagsOnCards}
                            on:click={() => toggleSetting("showTagsOnCards")}
                        >
                            {#if settings.showTagsOnCards}
                                <Check class="w-4 h-4" aria-hidden="true" /> Shown
                            {:else}
                                Hidden
                            {/if}
                        </button>
                    </div>

                    <div class="flex items-center justify-between gap-3 px-3.5 py-3">
                        <div class="flex items-center gap-3">
                            <Calendar class="w-4 h-4 text-base-content/70 shrink-0" aria-hidden="true" />
                            <div class="flex flex-col">
                                <span class="font-semibold text-sm">Added & Updated Dates</span>
                                <span class="text-xs text-base-content/75">Compact dates at bottom</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={settings.showTimestampsOnCards}
                            aria-label="Show added and updated dates on item cards"
                            class="btn btn-sm min-h-11 min-w-24 shrink-0"
                            class:btn-primary={settings.showTimestampsOnCards}
                            class:btn-outline={!settings.showTimestampsOnCards}
                            on:click={() => toggleSetting("showTimestampsOnCards")}
                        >
                            {#if settings.showTimestampsOnCards}
                                <Check class="w-4 h-4" aria-hidden="true" /> Shown
                            {:else}
                                Hidden
                            {/if}
                        </button>
                    </div>
                </section>
            </div>

            <div class="lg:col-span-2 lg:sticky lg:top-4 flex flex-col gap-2" aria-hidden="true">
                <span class="text-xs font-semibold uppercase tracking-wide text-base-content/70">Live Card Preview</span>
                <div class="card bg-base-200 border border-base-300 shadow-sm w-full overflow-hidden">
                    <div class="h-20 w-full bg-base-300 flex items-center justify-center text-base-content/40">
                        <ImageIcon class="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div class="card-body p-3.5 gap-1.5">
                        <div class="flex items-center justify-between gap-2">
                            <h2 class="card-title text-base font-bold">Example Item</h2>
                        </div>
                        {#if settings.showDescriptionOnCards}
                            <p class="text-xs text-base-content/75">Short note about this item</p>
                        {/if}
                        {#if settings.showTagsOnCards || settings.showTimestampsOnCards}
                            <div class="pt-1 flex flex-col gap-1.5">
                                {#if settings.showTagsOnCards}
                                    <div class="flex flex-wrap gap-1.5">
                                        <span class="badge badge-primary badge-sm font-semibold"># kitchen</span>
                                    </div>
                                {/if}
                                {#if settings.showTimestampsOnCards}
                                    <div class="text-xs text-base-content/70 pt-1.5 border-t border-base-300">
                                        Added Nov 28, 2026
                                    </div>
                                {/if}
                            </div>
                        {/if}
                    </div>
                </div>
            </div>
        </div>
    </main>
</AuthCheck>
