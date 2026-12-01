/** Page numbers with ellipses, so 1000+ pages stay usable: 1 … 4 5 [6] 7 8 … 1000 */
export function pageList(page: number, count: number): (number | '…')[] {
  const set = new Set([1, count, page - 2, page - 1, page, page + 1, page + 2].filter((p) => p >= 1 && p <= count));
  const sorted = [...set].sort((a, b) => a - b), out: (number | '…')[] = [];
  sorted.forEach((p, i) => { if (i && p - sorted[i - 1] > 1) out.push('…'); out.push(p); });
  return out;
}

/** A SimpleTable cell: plain text, a badge or inline code. */
export type Cell = string | number | { text: string; badge?: string; code?: boolean };
