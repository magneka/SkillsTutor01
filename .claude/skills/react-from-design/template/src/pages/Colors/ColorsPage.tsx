import { Swatch, ScaleStrip, SurfaceSwatch } from '../../components/Colors/Swatch';
import { SimpleTable } from '../../components/Table/SimpleTable';
import { Row, Col } from '../../components/Grid/Grid';
import { PageShell, Demo } from '../Section';
import { useColorsPage } from './useColorsPage';

const SPACE = [4, 8, 12, 16, 24, 32, 48, 64];
const RADII = ['0', 'var(--radius-sm)', 'var(--radius)', 'var(--radius-lg)', 'var(--radius-pill)'];

export default function ColorsPage() {
  const { t, brand, neutrals, semantic, surfaces, sources, colors, source } = useColorsPage();
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <h3>{t('brand')}</h3>
      <div className="swatch-group">{brand.map((n) => <Swatch key={n} token={n} label={t(`n.${n}`)} />)}</div>
      <h3>{t('scales')}</h3>
      {['primary', 'secondary', 'accent'].map((n) => <ScaleStrip key={n} name={n} />)}
      <h3>{t('neutral')}</h3>
      <div className="swatch-group">{neutrals.map((n) => <Swatch key={n} token={n} label={t(`n.${n}`)} />)}</div>
      <div className="swatch-group">{semantic.map((n) => <Swatch key={n} token={n} label={t(`n.${n}`)} />)}</div>
      {surfaces.length > 0 && (
        <>
          <h3>{t('surfaces')}</h3>
          <p className="text-muted">{t('surfacesIntro')}</p>
          <Row g={3} className="mb-5">
            {surfaces.map((s, i) => <Col key={s.className} xs={12} sm={6} lg={3}><SurfaceSwatch className={s.className} label={s.label ?? `${s.kind} ${i + 1}`} kind={s.kind} bg={s.bg} fg={s.fg} /></Col>)}
          </Row>
        </>
      )}
      {sources.length > 0 && (
        <>
          <h3>{t('sources')}</h3>
          <SimpleTable variant="table-sm" caption={t('sources')} head={[t('token'), 'Hex', t('how')]}
            rows={sources.map(([k, how]) => [<code key={k}>--{k}</code>, colors[k] ?? '', how])} />
          {source && <p className="text-muted small">{source}</p>}
        </>
      )}
      <Demo title={t('spacing')}>
        {SPACE.map((px, i) => <div key={px} className="space-row"><span style={{ width: 90 }}>--space-{i + 1}</span><i style={{ width: px }} />{px}px</div>)}
      </Demo>
      <Demo title={t('radius')} row>
        {RADII.map((r) => <div key={r} className="radius-box" style={{ borderRadius: r }}>{r.replace(/var\(|\)/g, '')}</div>)}
      </Demo>
    </PageShell>
  );
}
