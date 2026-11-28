const ALLOWED_IMAGE_TYPES = new Set([
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/gif',
	'image/heic',
	'image/heif',
]);

export const INVALID_IMAGE_ERROR = 'Please select a JPEG, PNG, WebP, GIF, or HEIC image.';

/**
 * Returns true if the file's MIME type is one of the allowed raster image formats.
 */
export function isAllowedImageFile(file: Pick<File, 'type'>): boolean {
	return ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase());
}

export interface CompressOptions {
	maxDimension?: number;
	quality?: number;
}

/**
 * Computes aspect-preserving target dimensions capped at `maxDimension`.
 */
export function computeTargetDimensions(
	width: number,
	height: number,
	maxDimension = 1200,
): { width: number; height: number } {
	if (width <= 0 || height <= 0 || maxDimension <= 0) {
		return { width: Math.max(1, width), height: Math.max(1, height) };
	}
	const longest = Math.max(width, height);
	if (longest <= maxDimension) {
		return { width, height };
	}
	const scale = maxDimension / longest;
	return {
		width: Math.max(1, Math.round(width * scale)),
		height: Math.max(1, Math.round(height * scale)),
	};
}

/**
 * Resizes and compresses an image file in the browser using Canvas (WebP with JPEG fallback).
 * Falls back to the original file if compression is unavailable or produces a larger file.
 */
export async function compressImage(
	file: File,
	options: CompressOptions = {},
): Promise<{ blob: Blob; extension: string; contentType: string }> {
	const maxDimension = options.maxDimension ?? 1200;
	const quality = options.quality ?? 0.8;

	const fallbackExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
	const fallback = {
		blob: file,
		extension: fallbackExt,
		contentType: file.type || 'image/jpeg',
	};

	if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
		return fallback;
	}

	let bitmap: ImageBitmap | null = null;
	try {
		bitmap = await createImageBitmap(file);
		const target = computeTargetDimensions(bitmap.width, bitmap.height, maxDimension);
		const canvas = document.createElement('canvas');
		canvas.width = target.width;
		canvas.height = target.height;
		const ctx = canvas.getContext('2d');
		if (!ctx) return fallback;

		ctx.drawImage(bitmap, 0, 0, target.width, target.height);

		const webpBlob = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, 'image/webp', quality),
		);
		if (webpBlob && webpBlob.type === 'image/webp' && webpBlob.size < file.size) {
			return { blob: webpBlob, extension: 'webp', contentType: 'image/webp' };
		}

		const jpegBlob = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, 'image/jpeg', quality),
		);
		if (jpegBlob && jpegBlob.size < file.size) {
			return { blob: jpegBlob, extension: 'jpg', contentType: 'image/jpeg' };
		}

		return fallback;
	} catch {
		return fallback;
	} finally {
		bitmap?.close();
	}
}
