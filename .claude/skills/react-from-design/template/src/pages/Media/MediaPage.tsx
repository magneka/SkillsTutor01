import { MediaCard } from '../../components/Media/MediaCard';
import { Lightbox } from '../../components/Media/Lightbox';
import { ContextMenu } from '../../components/Media/ContextMenu';
import { Row, Col } from '../../components/Grid/Grid';
import { PageShell, Demo } from '../Section';
import { useMediaPage } from './useMediaPage';

export default function MediaPage() {
  const { t, cards, images, index, setIndex, menu, setMenu, closeMenu, onMenuSelect, menuItems, poster } = useMediaPage();
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <Demo>
        <Row g={4}>
          {cards.map((c, i) => (
            <Col key={c.title} {...c.span}>
              <MediaCard src={images[i].src} alt={c.title} title={c.title} caption={c.caption} ratio={c.ratio} variant={c.variant} openLabel={t('openImage')}
                onOpen={() => setIndex(i)} onMenu={(x, y) => setMenu({ x, y, i })} />
            </Col>
          ))}
          <Col xs={12} lg={6}>
            <figure className="media-card">
              <div className="ratio-16x9"><video controls preload="none" poster={poster}><source src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" type="video/mp4" /></video></div>
              <figcaption><b>{t('video')}</b>{t('videoC')}</figcaption>
            </figure>
          </Col>
        </Row>
      </Demo>
      <Lightbox images={images} index={index} onIndex={setIndex} onClose={() => setIndex(null)}
        labels={{ previous: t('prev'), next: t('next'), close: t('common:actions.close'), viewer: t('viewer') }} />
      <ContextMenu at={menu} items={menuItems} onSelect={onMenuSelect} onClose={closeMenu} />
    </PageShell>
  );
}
