<script lang="ts">
  import Button from '../../lib/components/Buttons/Button.svelte';
  import ButtonGroup from '../../lib/components/Buttons/ButtonGroup.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createButtonsPage } from './buttons.svelte';

  const page = createButtonsPage();
  const t = page.t;
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <Demo title={t('variants')} row>
    {#each page.variants as v (v)}<Button variant={v} tooltip={t('tip', { name: v })}>{v}</Button>{/each}
  </Demo>
  <Demo title={t('outline')} row>
    <Button appearance="outline" tooltip={t('outlineL')}>{t('outlineL')}</Button>
    <Button appearance="outline" variant="secondary" tooltip="{t('outlineL')} secondary">{t('outlineL')} secondary</Button>
    <Button appearance="outline" variant="danger" tooltip="{t('outlineL')} danger">{t('outlineL')} danger</Button>
    <Button appearance="ghost" tooltip={t('ghost')}>{t('ghost')}</Button>
    <Button appearance="link" tooltip={t('link')}>{t('link')}</Button>
  </Demo>
  <Demo title={t('sizes')} row>
    <Button size="sm" tooltip={t('small')}>{t('small')}</Button>
    <Button tooltip={t('default')}>{t('default')}</Button>
    <Button size="lg" tooltip={t('large')}>{t('large')}</Button>
    <Button icon="plus" tooltip={t('new')}>{t('new')}</Button>
    <Button appearance="outline" iconRight="download" tooltip={t('download')}>{t('download')}</Button>
    <Button iconOnly icon="edit" aria-label={t('edit')} tooltip={t('edit')} />
    <Button iconOnly icon="trash" appearance="outline" variant="danger" aria-label={t('common:actions.delete')} tooltip={t('common:actions.delete')} />
    <Button iconOnly icon="heart" appearance="ghost" aria-label={t('fav')} tooltip={t('fav')} />
    <Button disabled>{t('disabled')}</Button>
    <Button variant="secondary" loading={page.loading} onclick={page.fakeSave} tooltip={t('loading')}>{t('loading')}</Button>
  </Demo>
  <Demo title={t('group')}>
    <ButtonGroup label={t('view')}>
      {#each page.views as v (v)}<Button appearance={page.view === v ? 'solid' : 'outline'} aria-pressed={page.view === v} onclick={() => page.setView(v)} tooltip={t(v)}>{t(v)}</Button>{/each}
    </ButtonGroup>
    <Button block class="mt-4" tooltip={t('full')}>{t('full')}</Button>
  </Demo>
</PageShell>
