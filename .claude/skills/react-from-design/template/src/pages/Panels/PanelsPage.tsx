import { Panel } from '../../components/Panels/Panel';
import { Alert } from '../../components/Panels/Alert';
import { Jumbotron } from '../../components/Panels/Jumbotron';
import { Button } from '../../components/Buttons/Button';
import { ProgressBar } from '../../components/Dashboard/KpiCard';
import { Row, Col } from '../../components/Grid/Grid';
import { PageShell, Demo } from '../Section';
import { usePanelsPage } from './usePanelsPage';

export default function PanelsPage() {
  const { t, variants, siteCards, siteBands, notify } = usePanelsPage();
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <Demo title={t('styles')}>
        <Row g={4}>
          {variants.map((v) => (
            <Col key={v} xs={12} md={6} lg={4}>
              <Panel variant={v} title={['edge', 'dashed'].includes(v) ? undefined : v} footer={v === 'default' || v === 'dark' ? t('footer') : undefined}>
                {['edge', 'dashed'].includes(v) && <h4>{v}</h4>}<p>{t('body')}</p>
              </Panel>
            </Col>
          ))}
        </Row>
      </Demo>
      <Demo title={t('gridIn')}>
        <Panel variant="thick" icon="user" title={t('profile')} footer={<div className="d-flex justify-between align-center flex-wrap gap-2"><span>{t('updated')}</span><Button size="sm">{t('edit')}</Button></div>}>
          <Row g={4}>
            <Col xs={12} md={4}><h4>{t('contact')}</h4><p>Kari Nordmann<br />kari@example.com</p></Col>
            <Col xs={12} md={4}><h4>{t('plan')}</h4><p><span className="badge">Business</span></p></Col>
            <Col xs={12} md={4}><h4>{t('usage')}</h4><ProgressBar value={72} label={t('used')} /></Col>
          </Row>
        </Panel>
      </Demo>
      {siteCards.length > 0 && (
        <Demo title={t('site')}>
          <Row g={4}>{siteCards.map((s) => <Col key={s.n} xs={12} md={6} lg={4}><Panel surface={s.n} title={s.label ?? `Card ${s.n}`}><p>{t('siteText')} <code>.surface-{s.n}</code></p></Panel></Col>)}</Row>
        </Demo>
      )}
      <Demo title={t('alerts')}>
        <Alert type="info" title={t('a.infoT')}>{t('a.info')}</Alert>
        <Alert type="success" title={t('a.successT')}>{t('a.success')}</Alert>
        <Alert type="warning" title={t('a.warningT')}>{t('a.warning')}</Alert>
        <Alert type="danger" title={t('a.dangerT')} dismissible>{t('a.danger')}</Alert>
        <Alert type="primary" dismissible>{t('a.primary')}</Alert>
      </Demo>
      <Demo title={t('toasts')} row>
        <Button variant="secondary" onClick={() => notify('info')}>{t('b.info')}</Button>
        <Button variant="success" onClick={() => notify('success')}>{t('b.success')}</Button>
        <Button variant="danger" onClick={() => notify('error')}>{t('b.error')}</Button>
      </Demo>
      <Demo title={t('jumbos')}>
        <Jumbotron title={t('j.primary')} actions={<Button size="lg" variant="accent">{t('j.start')}</Button>}>{t('j.text')}</Jumbotron>
        <Jumbotron variant="secondary" title={t('j.secondary')}>{t('j.text')}</Jumbotron>
        <Row g={4}>
          <Col xs={12} md={6}><Jumbotron variant="accent" size="sm" className="mb-0" title={t('j.accent')} /></Col>
          <Col xs={12} md={6}><Jumbotron variant="outline" size="sm" className="mb-0" title={t('j.outline')} /></Col>
        </Row>
        <Jumbotron variant="gradient" className="mt-4" title={t('j.gradient')}>{t('j.text')}</Jumbotron>
      </Demo>
      {siteBands.length > 0 && (
        <Demo title={t('siteBands')}>
          {siteBands.map((s) => <Jumbotron key={s.n} size="sm" surface={s.n} title={s.label ?? `Section ${s.n}`}>{t('siteBandText')}</Jumbotron>)}
        </Demo>
      )}
    </PageShell>
  );
}
