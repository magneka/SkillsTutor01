<script setup lang="ts">
import Icon from '../../components/Icon/Icon.vue';
import Logo from '../../components/Header/Logo.vue';
import PageShell from '../PageShell.vue';
import { useHeaderFooterPage } from './useHeaderFooterPage';

/** The site's original menu items, rendered with the same header styles (static example). */
const { t, siteNav, open, toggle } = useHeaderFooterPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <h3>{{ t('original') }}</h3>
    <div class="site-header site-header-demo" role="presentation">
      <div class="header-inner">
        <span class="brand"><Logo /></span>
        <nav class="main-nav" :aria-label="t('original')">
          <ul class="nav-list">
            <template v-for="(n, i) in siteNav" :key="n.label">
              <li v-if="n.children?.length" class="nav-item has-sub">
                <button type="button" class="nav-link" aria-haspopup="true" :aria-expanded="open === i" :aria-current="i === 0 ? 'page' : undefined" @click="toggle(i)">
                  {{ n.label }}<Icon name="chevron" />
                </button>
                <ul class="sub-menu"><li v-for="c in n.children" :key="c"><a href="#top" @click.prevent>{{ c }}</a></li></ul>
              </li>
              <li v-else class="nav-item"><a class="nav-link" href="#top" :aria-current="i === 0 ? 'page' : undefined" @click.prevent>{{ n.label }}</a></li>
            </template>
          </ul>
        </nav>
      </div>
    </div>
  </PageShell>
</template>
