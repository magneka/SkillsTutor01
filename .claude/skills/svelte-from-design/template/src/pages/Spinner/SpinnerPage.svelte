<script lang="ts">
  import Spinner from '../../lib/components/Spinner/Spinner.svelte';
  import Button from '../../lib/components/Buttons/Button.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createSpinnerPage } from './spinner.svelte';

  const page = createSpinnerPage();
  const t = page.t;
  const l = $derived(t('common:loading'));
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <Demo title={t('inline')} row>
    <Spinner size="sm" label={l} /><Spinner label={l} /><Spinner size="lg" label={l} /><Spinner color="accent" label={l} /><Spinner color="secondary" label={l} /><Spinner variant="dots" label={l} />
  </Demo>
  <Demo row>
    <Button onclick={page.overlay}>{t('overlay')}</Button>
    <Button appearance="outline" loading={page.busy} onclick={page.buttonLoad}>{t('button')}</Button>
  </Demo>
</PageShell>
