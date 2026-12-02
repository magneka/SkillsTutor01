<script setup lang="ts">
import Button from '../../components/Buttons/Button.vue';
import ButtonGroup from '../../components/Buttons/ButtonGroup.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useButtonsPage } from './useButtonsPage';

const { t, variants, loading, fakeSave, view, views } = useButtonsPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <Demo :title="t('variants')" row>
      <Button v-for="v in variants" :key="v" :variant="v" :tooltip="t('tip', { name: v })">{{ v }}</Button>
    </Demo>
    <Demo :title="t('outline')" row>
      <Button appearance="outline" :tooltip="t('outlineL')">{{ t('outlineL') }}</Button>
      <Button appearance="outline" variant="secondary" :tooltip="`${t('outlineL')} secondary`">{{ t('outlineL') }} secondary</Button>
      <Button appearance="outline" variant="danger" :tooltip="`${t('outlineL')} danger`">{{ t('outlineL') }} danger</Button>
      <Button appearance="ghost" :tooltip="t('ghost')">{{ t('ghost') }}</Button>
      <Button appearance="link" :tooltip="t('link')">{{ t('link') }}</Button>
    </Demo>
    <Demo :title="t('sizes')" row>
      <Button size="sm" :tooltip="t('small')">{{ t('small') }}</Button>
      <Button :tooltip="t('default')">{{ t('default') }}</Button>
      <Button size="lg" :tooltip="t('large')">{{ t('large') }}</Button>
      <Button icon="plus" :tooltip="t('new')">{{ t('new') }}</Button>
      <Button appearance="outline" icon-right="download" :tooltip="t('download')">{{ t('download') }}</Button>
      <Button icon-only icon="edit" :aria-label="t('edit')" :tooltip="t('edit')" />
      <Button icon-only icon="trash" appearance="outline" variant="danger" :aria-label="t('common:actions.delete')" :tooltip="t('common:actions.delete')" />
      <Button icon-only icon="heart" appearance="ghost" :aria-label="t('fav')" :tooltip="t('fav')" />
      <Button disabled>{{ t('disabled') }}</Button>
      <Button variant="secondary" :loading="loading" :tooltip="t('loading')" @click="fakeSave">{{ t('loading') }}</Button>
    </Demo>
    <Demo :title="t('group')">
      <ButtonGroup :label="t('view')">
        <Button v-for="v in views" :key="v" :appearance="view === v ? 'solid' : 'outline'" :aria-pressed="view === v" :tooltip="t(v)" @click="view = v">{{ t(v) }}</Button>
      </ButtonGroup>
      <Button block class="mt-4" :tooltip="t('full')">{{ t('full') }}</Button>
    </Demo>
  </PageShell>
</template>
