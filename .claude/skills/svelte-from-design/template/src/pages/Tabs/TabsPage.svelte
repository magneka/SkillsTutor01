<script lang="ts">
  import Tabs from '../../lib/components/Tabs/Tabs.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createTabsPage } from './tabs';

  const page = createTabsPage();
  const t = page.t;
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <Demo title={t('underline')}><Tabs label={t('underline')} items={page.items} /></Demo>
  <Demo title={t('bordered')}><Tabs label={t('bordered')} items={page.items} variant="bordered" /></Demo>
  <Demo title={t('primary')}><Tabs label={t('primary')} items={page.items} variant="bordered" color="primary" /></Demo>
  <Demo title={t('filled')}><Tabs label={t('filled')} items={page.items} variant="filled" /></Demo>
  <Demo title={t('pills')}><Tabs label={t('pills')} items={page.items} variant="pills" /></Demo>
</PageShell>
