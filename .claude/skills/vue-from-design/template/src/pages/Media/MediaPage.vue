<script setup lang="ts">
import MediaCard from '../../components/Media/MediaCard.vue';
import Lightbox from '../../components/Media/Lightbox.vue';
import ContextMenu from '../../components/Media/ContextMenu.vue';
import Row from '../../components/Grid/Row.vue';
import Col from '../../components/Grid/Col.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useMediaPage } from './useMediaPage';

const { t, cards, images, index, menu, onMenuSelect, menuItems, poster } = useMediaPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <Demo>
      <Row :g="4">
        <Col v-for="(c, i) in cards" :key="c.key" v-bind="c.span">
          <MediaCard :src="c.src" :alt="c.title" :title="c.title" :caption="c.caption" :ratio="c.ratio" :variant="c.variant" :open-label="t('openImage')"
            @open="index = i" @menu="(x, y) => (menu = { x, y, i })" />
        </Col>
        <Col :xs="12" :lg="6">
          <figure class="media-card">
            <div class="ratio-16x9"><video controls preload="none" :poster="poster"><source src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" type="video/mp4" /></video></div>
            <figcaption><b>{{ t('video') }}</b>{{ t('videoC') }}</figcaption>
          </figure>
        </Col>
      </Row>
    </Demo>
    <Lightbox v-model:index="index" :images="images" :labels="{ previous: t('prev'), next: t('next'), close: t('common:actions.close'), viewer: t('viewer') }" @close="index = null" />
    <ContextMenu :at="menu" :items="menuItems" @select="onMenuSelect" @close="menu = null" />
  </PageShell>
</template>
