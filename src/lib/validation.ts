const SLUG_RE = /^(?=[a-zA-Z0-9._]{3,16}$)(?!.*[_.]{2})[^_.].*[^_.]$/;
const ITEM_RE = /^(?=[a-zA-Z0-9._ ]{3,50}$)(?!.*[_.]{2})[^_. ].*[^_. ]$/;

export const SLUG_ERROR =
	'Must be 3–16 characters using letters, numbers, "." or "_" (no leading, trailing, or consecutive "." / "_").';
export const ITEM_NAME_ERROR =
	'Must be 3–50 characters using letters, numbers, spaces, "." or "_" (no leading/trailing spaces, "." or "_").';
export const ITEM_DESC_ERROR =
	'Optional, but if entered must be 3–50 characters using letters, numbers, spaces, "." or "_".';

export function isValidSlugName(value: string): boolean {
	return SLUG_RE.test(value);
}

export function isValidItemName(value: string): boolean {
	return ITEM_RE.test(value);
}

export function isValidItemDescription(value: string): boolean {
	return value.length === 0 || ITEM_RE.test(value);
}
