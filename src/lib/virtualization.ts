export interface VirtualWindowParams {
	totalItems: number;
	scrollY: number;
	viewportHeight: number;
	viewportWidth: number;
	containerTop: number;
	rowHeight: number;
	rowGap?: number;
	overscanRows?: number;
}

export interface VirtualWindow {
	columns: number;
	startIndex: number;
	endIndex: number;
	paddingTop: number;
	paddingBottom: number;
}

/**
 * Returns the responsive grid column count matching Tailwind breakpoints (`sm` = 640px, `lg` = 1024px).
 */
export function getColumnCount(viewportWidth: number): number {
	if (viewportWidth >= 1024) return 3;
	if (viewportWidth >= 640) return 2;
	return 1;
}

/**
 * Computes the visible item slice and spacer padding for a responsive virtualized grid.
 */
export function computeVisibleWindow({
	totalItems,
	scrollY,
	viewportHeight,
	viewportWidth,
	containerTop,
	rowHeight,
	rowGap = 16,
	overscanRows = 2,
}: VirtualWindowParams): VirtualWindow {
	const columns = getColumnCount(viewportWidth);
	if (totalItems <= 0 || rowHeight <= 0) {
		return { columns, startIndex: 0, endIndex: 0, paddingTop: 0, paddingBottom: 0 };
	}

	const stride = rowHeight + rowGap;
	const totalRows = Math.ceil(totalItems / columns);
	const relativeScrollTop = Math.max(0, scrollY - containerTop);
	const relativeScrollBottom = Math.max(0, scrollY + viewportHeight - containerTop);

	const firstVisibleRow = Math.floor(relativeScrollTop / stride);
	const lastVisibleRow = Math.floor(relativeScrollBottom / stride);
	const visibleRows = Math.max(1, Math.ceil(viewportHeight / stride));
	const maxStartRow = Math.max(0, totalRows - visibleRows);

	const endRow = Math.min(totalRows - 1, lastVisibleRow + overscanRows);
	const startRow = Math.min(maxStartRow, Math.max(0, firstVisibleRow - overscanRows));

	const startIndex = startRow * columns;
	const endIndex = Math.min(totalItems, (endRow + 1) * columns);
	const paddingTop = startRow * stride;
	const remainingRows = Math.max(0, totalRows - 1 - endRow);
	const paddingBottom = remainingRows * stride;

	return { columns, startIndex, endIndex, paddingTop, paddingBottom };
}
