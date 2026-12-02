<script setup lang="ts">
import Spinner from '../../components/Spinner/Spinner.vue';
import Button from '../../components/Buttons/Button.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useSpinnerPage } from './useSpinnerPage';

const { t, overlay, busy, buttonLoad } = useSpinnerPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <Demo :title="t('inline')" row>
      <Spinner size="sm" :label="t('common:loading')" /><Spinner :label="t('common:loading')" /><Spinner size="lg" :label="t('common:loading')" />
      <Spinner color="accent" :label="t('common:loading')" /><Spinner color="secondary" :label="t('common:loading')" /><Spinner variant="dots" :label="t('common:loading')" />
    </Demo>
    <Demo row>
      <Button @click="overlay">{{ t('overlay') }}</Button>
      <Button appearance="outline" :loading="busy" @click="buttonLoad">{{ t('button') }}</Button>
    </Demo>
  </PageShell>
</template>
