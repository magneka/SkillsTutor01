import { Link, useNavigate } from 'react-router-dom';
import { Jumbotron } from '../../components/Panels/Jumbotron';
import { Panel } from '../../components/Panels/Panel';
import { Button } from '../../components/Buttons/Button';
import { Row, Col } from '../../components/Grid/Grid';
import { useHomePage } from './useHomePage';

export default function HomePage() {
  const { t, brand, pages } = useHomePage();
  const go = useNavigate();
  return (
    <>
      <Jumbotron full variant="soft" eyebrow={t('eyebrow')} title={t('title', { name: brand.name })}
        actions={<><Button size="lg" iconRight="arrow" onClick={() => go('/colors')}>{t('explore')}</Button><Button size="lg" appearance="outline" onClick={() => go('/buttons')}>{t('components')}</Button></>}>
        {brand.tagline}
      </Jumbotron>
      <div className="container-xl page">
        <h2>{t('overview')}</h2>
        <Row g={4} className="home-cards">
          {pages.map((p) => (
            <Col key={p.key} xs={12} sm={6} lg={4}>
              <Link to={p.path}><Panel title={t(`common:menu.${p.key}`)}>{t(`desc.${p.key}`)}</Panel></Link>
            </Col>
          ))}
        </Row>
      </div>
    </>
  );
}
