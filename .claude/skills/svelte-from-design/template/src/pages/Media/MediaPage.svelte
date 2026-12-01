<script lang="ts">
  import MediaCard from '../../lib/components/Media/MediaCard.svelte';
  import Lightbox from '../../lib/components/Media/Lightbox.svelte';
  import ContextMenu from '../../lib/components/Media/ContextMenu.svelte';
  import Row from '../../lib/components/Grid/Row.svelte';
  import Col from '../../lib/components/Grid/Col.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createMediaPage } from './media.svelte';

  const page = createMediaPage();
  const t = page.t;
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <Demo>
    <Row g={4}>
      {#each page.cards as c, i (c.key)}
        <Col {...c.span}>
          <MediaCard src={page.srcs[i]} alt={t(c.key)} title={t(c.key)} caption={t(c.caption)} ratio={c.ratio} variant={c.variant} openLabel={t('openImage')}
            onOpen={() => page.setIndex(i)} onMenu={(x, y) => page.openMenu(x, y, i)} />
        </Col>
      {/each}
      <Col xs={12} lg={6}>
        <figure class="media-card">
          <div class="ratio-16x9"><video controls preload="none" poster={page.poster}><source src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" type="video/mp4" /><track kind="captions" /></video></div>
          <figcaption><b>{t('video')}</b>{t('videoC')}</figcaption>
        </figure>
      </Col>
    </Row>
  </Demo>
  <Lightbox images={page.images} index={page.index} onIndex={(i) => page.setIndex(i)} onClose={() => page.setIndex(null)}
    labels={{ previous: t('prev'), next: t('next'), close: t('common:actions.close'), viewer: t('viewer') }} />
  <ContextMenu at={page.menu} items={page.menuItems} onSelect={(id) => page.onMenuSelect(id)} onClose={() => page.closeMenu()} />
</PageShell>
