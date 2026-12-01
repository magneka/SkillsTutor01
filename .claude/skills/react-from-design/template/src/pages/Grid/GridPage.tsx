import type { ReactNode } from 'react';
import { Row, Col } from '../../components/Grid/Grid';
import { SimpleTable } from '../../components/Table/SimpleTable';
import { PageShell, Demo } from '../Section';
import { useGridPage } from './useGridPage';

const Cell = ({ children }: { children: ReactNode }) => <div>{children}</div>;

export default function GridPage() {
  const { t, tiers } = useGridPage();
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <div className="grid-demo">
        <SimpleTable variant="table-sm" caption={t('title')} head={[t('tier'), t('min'), t('prefix'), t('container')]} rows={tiers} />
        <Demo title={t('spans')}>
          <Row g={2}>{Array.from({ length: 12 }, (_, i) => <Col key={i} xs={1}><Cell>1</Cell></Col>)}</Row>
          <Row>{[1, 2, 3].map((i) => <Col key={i} md={4}><Cell>md-4</Cell></Col>)}</Row>
          <Row>{[1, 2].map((i) => <Col key={i} sm={6}><Cell>sm-6</Cell></Col>)}</Row>
        </Demo>
        <Demo title={t('responsive')}>
          <Row>{[1, 2, 3, 4].map((i) => <Col key={i} xs={12} md={6} lg={3}><Cell>12 / md-6 / lg-3</Cell></Col>)}</Row>
        </Demo>
        <Demo title={t('auto')}>
          <Row><Col><Cell>col</Cell></Col><Col><Cell>col</Cell></Col><Col xs="auto"><Cell>col-auto</Cell></Col><Col><Cell>col</Cell></Col></Row>
          <Row><Col md={4}><Cell>md-4</Cell></Col><Col md={4} offsetMd={4}><Cell>md-4 offset-md-4</Cell></Col></Row>
          <Row><Col md={6} offsetMd={3}><Cell>md-6 offset-md-3</Cell></Col></Row>
          <Row><Col md={8}><Cell>md-8<Row className="nested-demo mt-3 mb-0"><Col xs={6}><Cell>6</Cell></Col><Col xs={6}><Cell>6</Cell></Col></Row></Cell></Col><Col md={4}><Cell>md-4</Cell></Col></Row>
        </Demo>
        <Demo title={t('gutters')}>
          <Row g={0}>{[1, 2, 3].map((i) => <Col key={i} xs={4}><Cell>g-0</Cell></Col>)}</Row>
          <Row g={3}>{[1, 2, 3].map((i) => <Col key={i} xs={4}><Cell>g-3</Cell></Col>)}</Row>
          <Row gx={5} gy={2}>{[1, 2, 3, 4].map((i) => <Col key={i} xs={6}><Cell>gx-5 gy-2</Cell></Col>)}</Row>
        </Demo>
      </div>
    </PageShell>
  );
}
