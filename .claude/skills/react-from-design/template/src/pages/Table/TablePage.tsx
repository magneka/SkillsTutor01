import { DataTable, type Column } from '../../components/Table/DataTable';
import { SimpleTable } from '../../components/Table/SimpleTable';
import { Button } from '../../components/Buttons/Button';
import { Row, Col } from '../../components/Grid/Grid';
import type { PersonRow } from '../../reduxstore/table/demoData';
import { PageShell, Demo } from '../Section';
import { useTablePage } from './useTablePage';

export default function TablePage() {
  const { t, fmt, view, table, departments, pageSizes, load, onSort, onSearch, onDepartment, onPage, onPageSize } = useTablePage();
  const columns: Column<PersonRow>[] = [
    { key: 'id', label: t('c.id'), align: 'right', render: (r) => fmt.int.format(r.id) },
    { key: 'name', label: t('c.name') },
    { key: 'city', label: t('c.city') },
    { key: 'department', label: t('c.department') },
    { key: 'salary', label: t('c.salary'), align: 'right', render: (r) => fmt.money.format(r.salary) },
    { key: 'started', label: t('c.started'), render: (r) => fmt.date.format(new Date(r.started)) },
    { key: 'active', label: t('c.active'), render: (r) => <span className={`badge ${r.active ? 'badge-success' : 'badge-neutral'}`}>{r.active ? t('active') : t('inactive')}</span> },
  ];
  const sample = view.rows.slice(0, 4).map((r) => [r.name, r.city, <span key={r.id} className={`badge ${r.active ? 'badge-success' : 'badge-neutral'}`}>{r.active ? t('active') : t('inactive')}</span>, fmt.money.format(r.salary)]);
  const head = [t('c.name'), t('c.city'), t('c.active'), t('c.salary')];
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <div className="demo-row mb-4">
        <Button icon="download" onClick={() => void load()} loading={table.status === 'loading'}>{t('reload')}</Button>
        <Button appearance="outline" variant="danger" onClick={() => void load(true)}>{t('fail')}</Button>
      </div>
      <DataTable<PersonRow> columns={columns} caption={t('caption')} rows={view.rows} total={view.total} page={view.page} pageCount={view.pageCount}
        pageSize={table.pageSize} pageSizes={pageSizes} sort={table.sort} search={table.search} loading={table.status === 'loading'}
        onSort={onSort} onSearch={onSearch} onPage={onPage} onPageSize={onPageSize}
        filters={<select aria-label={t('department')} value={table.department} onChange={(e) => onDepartment(e.target.value)}>
          <option value="">{t('department')}: {t('common:table.all')}</option>{departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>} />
      <Demo title={t('styles')}>
        <Row g={4}>
          <Col xs={12} lg={6}><h4>{t('s.default')}</h4><SimpleTable caption={t('s.default')} head={head} rows={sample} /></Col>
          <Col xs={12} lg={6}><h4>{t('s.striped')}</h4><SimpleTable variant="table-striped table-hover" caption={t('s.striped')} head={head} rows={sample} /></Col>
          <Col xs={12} lg={6}><h4>{t('s.bordered')}</h4><SimpleTable variant="table-bordered table-head-primary" caption={t('s.bordered')} head={head} rows={sample} /></Col>
          <Col xs={12} lg={6}><h4>{t('s.compact')}</h4><SimpleTable variant="table-sm table-head-dark" caption={t('s.compact')} head={head} rows={sample} /></Col>
        </Row>
      </Demo>
    </PageShell>
  );
}
