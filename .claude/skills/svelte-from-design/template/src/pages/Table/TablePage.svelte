<script lang="ts">
  import DataTable, { type Column } from '../../lib/components/Table/DataTable.svelte';
  import SimpleTable from '../../lib/components/Table/SimpleTable.svelte';
  import Button from '../../lib/components/Buttons/Button.svelte';
  import Row from '../../lib/components/Grid/Row.svelte';
  import Col from '../../lib/components/Grid/Col.svelte';
  import type { PersonRow } from '../../lib/stores/demoData';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createTablePage } from './table.svelte';

  const page = createTablePage();
  const { t, table } = page;
  const columns: Column<PersonRow>[] = $derived([
    { key: 'id', label: t('c.id'), align: 'right', render: (r) => page.fmt.int.format(r.id) },
    { key: 'name', label: t('c.name') },
    { key: 'city', label: t('c.city') },
    { key: 'department', label: t('c.department') },
    { key: 'salary', label: t('c.salary'), align: 'right', render: (r) => page.fmt.money.format(r.salary) },
    { key: 'started', label: t('c.started'), render: (r) => page.fmt.date.format(new Date(r.started)) },
    { key: 'active', label: t('c.active'), cell: activeBadge },
  ]);
  const badge = (r: PersonRow) => ({ text: r.active ? t('active') : t('inactive'), badge: r.active ? 'badge-success' : 'badge-neutral' });
  const sample = $derived(table.view.rows.slice(0, 4).map((r) => [r.name, r.city, badge(r), page.fmt.money.format(r.salary)]));
  const head = $derived([t('c.name'), t('c.city'), t('c.active'), t('c.salary')]);
</script>

{#snippet activeBadge(r: PersonRow)}
  <span class="badge {r.active ? 'badge-success' : 'badge-neutral'}">{r.active ? t('active') : t('inactive')}</span>
{/snippet}

{#snippet departmentFilter()}
  <select aria-label={t('department')} value={table.department} onchange={(e) => table.setDepartment(e.currentTarget.value)}>
    <option value="">{t('department')}: {t('common:table.all')}</option>
    {#each page.departments as d (d)}<option value={d}>{d}</option>{/each}
  </select>
{/snippet}

<PageShell title={t('title')} intro={t('intro')}>
  <div class="demo-row mb-4">
    <Button icon="download" onclick={() => void page.load()} loading={table.status === 'loading'}>{t('reload')}</Button>
    <Button appearance="outline" variant="danger" onclick={() => void page.load(true)}>{t('fail')}</Button>
  </div>
  <DataTable {columns} caption={t('caption')} rows={table.view.rows} total={table.view.total} page={table.view.page} pageCount={table.view.pageCount}
    pageSize={table.pageSize} pageSizes={page.pageSizes} sort={table.sort} search={table.search} loading={table.status === 'loading'}
    onSort={(k) => table.toggleSort(k)} onSearch={(s) => table.setSearch(s)} onPage={(p) => table.setPage(p)} onPageSize={(n) => table.setPageSize(n)}
    filters={departmentFilter} />
  <Demo title={t('styles')}>
    <Row g={4}>
      <Col xs={12} lg={6}><h4>{t('s.default')}</h4><SimpleTable caption={t('s.default')} {head} rows={sample} /></Col>
      <Col xs={12} lg={6}><h4>{t('s.striped')}</h4><SimpleTable variant="table-striped table-hover" caption={t('s.striped')} {head} rows={sample} /></Col>
      <Col xs={12} lg={6}><h4>{t('s.bordered')}</h4><SimpleTable variant="table-bordered table-head-primary" caption={t('s.bordered')} {head} rows={sample} /></Col>
      <Col xs={12} lg={6}><h4>{t('s.compact')}</h4><SimpleTable variant="table-sm table-head-dark" caption={t('s.compact')} {head} rows={sample} /></Col>
    </Row>
  </Demo>
</PageShell>
