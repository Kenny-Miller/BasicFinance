/**
 * Builds the window of visible page numbers used by the paginator.
 * @param totalPages Total number of pages available.
 * @param currentPage Current page number (1-based index).
 * @param maxVisiblePages Maximum number of page buttons to show, including the first and last
 *   pages. Defaults to 5.
 * @returns An array of page numbers and null values representing the visible pages and gaps.
 */
export function buildPaginationNumberWindow(
  totalPages: number,
  currentPage: number,
  maxVisiblePages = 5,
): (number | null)[] {
  if (totalPages <= maxVisiblePages) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const siblings = Math.max(0, Math.floor((maxVisiblePages - 3) / 2));
  const windowStart = Math.max(2, currentPage - siblings);
  const windowEnd = Math.min(totalPages - 1, currentPage + siblings);

  const items: (number | null)[] = [1];

  if (windowStart > 2) {
    items.push(null);
  }

  for (let page = windowStart; page <= windowEnd; page++) {
    items.push(page);
  }

  if (windowEnd < totalPages - 1) {
    items.push(null);
  }
  items.push(totalPages);

  return items;
}
