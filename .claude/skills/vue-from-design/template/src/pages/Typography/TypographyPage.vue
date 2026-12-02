<script setup lang="ts">
import FontSpecimen from '../../components/Typography/FontSpecimen.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useTypographyPage } from './useTypographyPage';

const { t, fonts, note, headings, code } = useTypographyPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="note">
    <FontSpecimen v-for="f in fonts" :key="f.family" :family="f.family" :weights="f.weights" :role="f.roles.map((r) => t(`r.${r}`)).join(' · ')"
      :sample="f.mono ? 'const x = await fetch(url); // 0O 1lI {}' : undefined" />
    <Demo :title="t('headings')">
      <component :is="h" v-for="h in headings" :key="h">{{ t(h) }}</component>
      <p class="lead">{{ t('lead') }}</p>
      <p v-html="t('body')" />
      <blockquote>{{ t('quote') }}</blockquote>
    </Demo>
    <Demo :title="t('code')">
      <pre><code>{{ code(t('code')) }}</code></pre>
    </Demo>
  </PageShell>
</template>
