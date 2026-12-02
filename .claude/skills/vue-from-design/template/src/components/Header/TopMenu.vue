<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { t } from '../../i18n/i18n';
import { toast } from '../../stores/ui/ui';
import { NAV, isGroup, type NavEntry } from '../../navigation';
import { config } from '../../theme/config';
import Icon from '../Icon/Icon.vue';
import Logo from './Logo.vue';
import LanguageSwitcher from './LanguageSwitcher.vue';
import './Header.css';

/** Sticky header in the site's own menu style. It routes between the design-system pages (Vue Router). */
withDefaults(defineProps<{ entries?: NavEntry[] }>(), { entries: () => NAV });
const route = useRoute();
const open = ref<string | null>(null);
const mobile = ref(false);
const nav = ref<HTMLElement | null>(null);

watch(() => route.path, () => { open.value = null; mobile.value = false; });
const close = (e: MouseEvent) => { if (!nav.value?.contains(e.target as Node)) open.value = null; };
const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') open.value = null; };
onMounted(() => { document.addEventListener('click', close); document.addEventListener('keydown', esc); });
onBeforeUnmount(() => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc); });

const search = (e: Event) => {
  const q = new FormData(e.currentTarget as HTMLFormElement).get('q') as string;
  toast.info(t('app.searchToast', { q: q || '…' }));
};
const groupActive = (paths: string[]) => paths.some((p) => route.path.startsWith(p));
</script>

<template>
  <header id="top" class="site-header">
    <div class="container-xl header-inner">
      <RouterLink class="brand" to="/" :aria-label="`${config.brand.name} – ${t('app.home')}`" active-class="" exact-active-class=""><Logo /></RouterLink>
      <button type="button" class="nav-toggle" :aria-expanded="mobile" aria-controls="main-nav" :aria-label="t('app.openMenu')" @click="mobile = !mobile">
        <Icon name="menu" />
      </button>
      <nav id="main-nav" ref="nav" :class="['main-nav', mobile && 'open']" :aria-label="t('app.designSystem')">
        <ul class="nav-list">
          <template v-for="e in entries" :key="e.key">
            <li v-if="isGroup(e)" class="nav-item has-sub">
              <button type="button" class="nav-link" aria-haspopup="true" :aria-expanded="open === e.key"
                :aria-current="groupActive(e.children.map((c) => c.path)) ? 'page' : undefined" @click="open = open === e.key ? null : e.key">
                {{ t(`menu.${e.key}`) }}<Icon name="chevron" />
              </button>
              <ul class="sub-menu">
                <li v-for="c in e.children" :key="c.key"><RouterLink :to="c.path">{{ t(`menu.${c.key}`) }}</RouterLink></li>
              </ul>
            </li>
            <li v-else class="nav-item"><RouterLink class="nav-link" :to="e.path">{{ t(`menu.${e.key}`) }}</RouterLink></li>
          </template>
        </ul>
        <LanguageSwitcher />
        <form class="nav-search" role="search" @submit.prevent="search">
          <input type="search" name="q" :placeholder="t('app.search')" :aria-label="t('app.search')" />
          <button type="submit" :aria-label="t('app.search')"><Icon name="search" /></button>
        </form>
      </nav>
    </div>
  </header>
</template>
