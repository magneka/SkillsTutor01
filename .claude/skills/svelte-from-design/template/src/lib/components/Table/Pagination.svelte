<script lang="ts">
  import { t } from '../../i18n/i18n.svelte';
  import { pageList } from './pageList';
  import './Table.css';

  let { page, pageCount, onChange }: { page: number; pageCount: number; onChange: (p: number) => void } = $props();
</script>

<ul class="pagination" aria-label={t('table.pagination')}>
  <li><button type="button" disabled={page <= 1} aria-label={t('actions.previous')} onclick={() => onChange(page - 1)}>‹</button></li>
  {#each pageList(page, pageCount) as p, i (`${p}-${i}`)}
    <li>
      {#if p === '…'}<span class="pagination-gap" aria-hidden="true">…</span>
      {:else}<button type="button" aria-current={p === page ? 'page' : undefined} aria-label={t('table.page', { n: p })} onclick={() => onChange(p)}>{p}</button>{/if}
    </li>
  {/each}
  <li><button type="button" disabled={page >= pageCount} aria-label={t('actions.next')} onclick={() => onChange(page + 1)}>›</button></li>
</ul>
