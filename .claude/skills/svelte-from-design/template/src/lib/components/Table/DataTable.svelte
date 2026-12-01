<script module lang="ts">
  import type { Snippet } from 'svelte';
  export interface Column<T> {
    key: keyof T & string;
    label: string;
    align?: 'left' | 'right';
    /** Text for the cell (default: the raw value). */
    render?: (row: T) => string;
    /** Custom markup for the cell, e.g. a badge. */
    cell?: Snippet<[T]>;
    sortable?: boolean;
  }
</script>

<script lang="ts" generics="T extends { id: number | string }">
  import { t } from '../../i18n/i18n.svelte';
  import Icon from '../Icon/Icon.svelte';
  import Spinner from '../Spinner/Spinner.svelte';
  import Pagination from './Pagination.svelte';
  import './Table.css';

  interface Props {
    columns: Column<T>[];
    /** Rows of the current page — already filtered and sorted by the store. */
    rows: T[];
    total: number;
    page: number;
    pageCount: number;
    pageSize: number;
    pageSizes: number[];
    sort: { key: string; dir: 'asc' | 'desc' } | null;
    search: string;
    loading?: boolean;
    /** Extra filter controls shown in the toolbar (e.g. a department select). */
    filters?: Snippet;
    caption: string;
    onSort: (key: keyof T & string) => void;
    onSearch: (term: string) => void;
    onPage: (page: number) => void;
    onPageSize: (size: number) => void;
  }

  /** Presentational table: search, filters, sortable headers, page-size select and pagination. No data logic inside. */
  let p: Props = $props();
  const from = $derived(p.total ? (p.page - 1) * p.pageSize + 1 : 0);
  const to = $derived(Math.min(p.page * p.pageSize, p.total));
  const ariaSort = (key: string) => (p.sort?.key === key ? (p.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
</script>

<div class="table-card">
  <div class="table-toolbar">
    <input type="search" value={p.search} placeholder={t('table.search')} aria-label={t('table.search')} oninput={(e) => p.onSearch(e.currentTarget.value)} />
    {@render p.filters?.()}
    <span class="badge badge-neutral" aria-live="polite">{t('table.rowsCount', { count: p.total })}</span>
  </div>
  <div class="table-wrap" aria-busy={p.loading || undefined}>
    <table class="table table-hover table-stack">
      <caption class="sr-only">{p.caption}</caption>
      <thead>
        <tr>
          {#each p.columns as c (c.key)}
            <th scope="col" aria-sort={ariaSort(c.key)} style:text-align={c.align === 'right' ? 'right' : undefined}>
              {#if c.sortable === false}{c.label}{:else}
                <button type="button" class="sort-btn" aria-label={t('table.sortBy', { col: c.label })} onclick={() => p.onSort(c.key)}>{c.label}<Icon name="sort" /></button>
              {/if}
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#if p.loading}
          <tr><td colspan={p.columns.length} class="text-center"><Spinner label={t('table.loading')} /> {t('table.loading')}</td></tr>
        {:else}
          {#each p.rows as r (r.id)}
            <tr>
              {#each p.columns as c (c.key)}
                <td data-label={c.label} style:text-align={c.align === 'right' ? 'right' : undefined}>{#if c.cell}{@render c.cell(r)}{:else}{c.render ? c.render(r) : String(r[c.key] ?? '')}{/if}</td>
              {/each}
            </tr>
          {:else}
            <tr><td colspan={p.columns.length} class="text-center text-muted">{t('table.noRows')}</td></tr>
          {/each}
        {/if}
      </tbody>
    </table>
  </div>
  <div class="table-footer">
    <label>{t('table.rows')}
      <select value={p.pageSize} onchange={(e) => p.onPageSize(Number(e.currentTarget.value))}>{#each p.pageSizes as n (n)}<option value={n}>{n}</option>{/each}</select>
    </label>
    <span>{t('table.range', { from, to, total: p.total })}</span>
    <Pagination page={p.page} pageCount={p.pageCount} onChange={p.onPage} />
  </div>
</div>
