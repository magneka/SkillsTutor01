<script lang="ts">
  import { router } from './lib/router/router.svelte';
  import { t } from './lib/i18n/i18n.svelte';
  import { SPRITE } from './lib/components/Icon/icons';
  import TopMenu from './lib/components/Header/TopMenu.svelte';
  import Footer from './lib/components/Footer/Footer.svelte';
  import Toaster from './lib/components/Panels/Toaster.svelte';
  import LoadingOverlay from './lib/components/Spinner/LoadingOverlay.svelte';
  import { pageFor } from './routes';

  const Page = $derived(pageFor(router.path));
</script>

<!-- One SVG sprite for every <Icon> (static markup from icons.ts) -->
{@html SPRITE}
<a class="skip-link" href="#main">{t('app.skip')}</a>
<div id="page">
  <TopMenu />
  <main id="main"><Page /></main>
  <Footer />
</div>
<Toaster />
<LoadingOverlay />
