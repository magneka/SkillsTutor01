import { useTranslation } from 'react-i18next';
import './Table.css';

/** Page numbers with ellipses, so 1000+ pages stay usable: 1 … 4 5 [6] 7 8 … 1000 */
export function pageList(page: number, count: number): (number | '…')[] {
  const set = new Set([1, count, page - 2, page - 1, page, page + 1, page + 2].filter((p) => p >= 1 && p <= count));
  const sorted = [...set].sort((a, b) => a - b), out: (number | '…')[] = [];
  sorted.forEach((p, i) => { if (i && p - sorted[i - 1] > 1) out.push('…'); out.push(p); });
  return out;
}

export function Pagination({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (p: number) => void }) {
  const { t } = useTranslation();
  return (
    <ul className="pagination" aria-label={t('table.pagination')}>
      <li><button type="button" disabled={page <= 1} aria-label={t('actions.previous')} onClick={() => onChange(page - 1)}>‹</button></li>
      {pageList(page, pageCount).map((p, i) => (
        <li key={`${p}-${i}`}>
          {p === '…' ? <span className="pagination-gap" aria-hidden="true">…</span>
            : <button type="button" aria-current={p === page ? 'page' : undefined} aria-label={t('table.page', { n: p })} onClick={() => onChange(p)}>{p}</button>}
        </li>
      ))}
      <li><button type="button" disabled={page >= pageCount} aria-label={t('actions.next')} onClick={() => onChange(page + 1)}>›</button></li>
    </ul>
  );
}
