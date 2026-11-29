const SLUG_RE = /^(?=[a-zA-Z0-9._]{3,16}$)(?!.*[_.]{2})[^_.].*[^_.]$/;

export const SLUG_ERROR =
	'Must be 3–16 characters using letters, numbers, "." or "_" (no leading, trailing, or consecutive "." / "_").';
export const ITEM_NAME_ERROR = 'Item name cannot be empty.';
export const ITEM_DESC_ERROR = '';

export function isValidSlugName(value: string): boolean {
	return SLUG_RE.test(value);
}

export function isValidItemName(value: string): boolean {
	return value.trim().length > 0;
}

export function isValidItemDescription(_value: string): boolean {
	return true;
}
