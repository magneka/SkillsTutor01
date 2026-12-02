<script setup lang="ts">
import Tabs from '../../components/Tabs/Tabs.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useTabsPage } from './useTabsPage';

const { t, items, demos } = useTabsPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <Demo v-for="d in demos" :key="d.key" :title="t(d.key)">
      <Tabs :label="t(d.key)" :items="items" :variant="'variant' in d ? d.variant : undefined" :color="'color' in d ? d.color : undefined">
        <template v-for="it in items" #[it.id] :key="it.id"><p>{{ it.content }}</p></template>
      </Tabs>
    </Demo>
  </PageShell>
</template>
