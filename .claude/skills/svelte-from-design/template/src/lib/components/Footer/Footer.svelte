<script lang="ts">
  import { config } from '../../theme/config';
  import { t } from '../../i18n/i18n.svelte';
  import Link from '../../router/Link.svelte';
  import Logo from '../Header/Logo.svelte';
  import './Footer.css';

  /** Footer with the site's own menu labels as link columns. */
  const groups = config.nav.filter((n) => n.children?.length).slice(0, 3);
  const cols = groups.length ? groups : [{ label: config.brand.name, children: config.nav.map((n) => n.label) }];
  const host = config.brand.source ? new URL(config.brand.source).hostname : null;
  const year = new Date().getFullYear();
</script>

<footer class="site-footer">
  <div class="container-xl">
    <div class="row g-4">
      <div class="col-12 col-lg-4">
        <Link class={['brand', config.brand.footerLogoOnDark && 'logo-on-dark'].filter(Boolean).join(' ')} to="/" current={false}><Logo footer /></Link>
        <p class="mt-3">{config.brand.tagline}</p>
      </div>
      {#each cols as g (g.label)}
        <div class="col-6 col-md-4 col-lg-{groups.length === 3 ? 2 : 4}">
          <h3>{g.label}</h3>
          <ul>{#each (g.children ?? []).slice(0, 6) as c (c)}<li><Link to="/" current={false}>{c}</Link></li>{/each}</ul>
        </div>
      {/each}
      <div class="col-12 col-md-4 col-lg-2"><h3>{t('app.contact')}</h3><ul><li><a href="mailto:hello@example.com">hello@example.com</a></li></ul></div>
    </div>
    <div class="footer-bottom">
      <span>{t('app.copyright', { year, name: config.brand.name })}</span>
      <span>{host ? t('app.derived', { host }) : t('app.original')}</span>
    </div>
  </div>
</footer>
