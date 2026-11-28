import type { ThemePreference } from '$lib/customtypes';

export const THEME_STORAGE_KEY = 'picventory-theme';

/**
 * Applies the selected theme to `<html>` and mirrors it to localStorage for flash-free loads.
 */
export function applyTheme(theme: ThemePreference): void {
	if (!globalThis.document) return;

	if (theme === 'light' || theme === 'dark') {
		globalThis.document.documentElement.setAttribute('data-theme', theme);
	} else {
		globalThis.document.documentElement.removeAttribute('data-theme');
	}

	try {
		globalThis.localStorage?.setItem(THEME_STORAGE_KEY, theme);
	} catch {
		// Ignore storage errors in restricted browsing modes
	}
}
