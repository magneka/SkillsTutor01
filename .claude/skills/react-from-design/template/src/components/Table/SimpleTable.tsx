import type { ReactNode } from 'react';
import './Table.css';

export interface SimpleTableProps {
  /** Any of: table-striped table-hover table-bordered table-sm table-head-primary table-head-dark */
  variant?: string;
  caption: string;
  head: string[];
  rows: ReactNode[][];
}

export function SimpleTable({ variant = '', caption, head, rows }: SimpleTableProps) {
  return (
    <div className="table-wrap">
      <table className={`table ${variant}`.trim()}>
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-label={head[j]}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
