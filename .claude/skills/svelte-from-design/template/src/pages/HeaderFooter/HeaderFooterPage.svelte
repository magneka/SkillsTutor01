<script lang="ts">
  import Icon from '../../lib/components/Icon/Icon.svelte';
  import Logo from '../../lib/components/Header/Logo.svelte';
  import PageShell from '../PageShell.svelte';
  import { createHeaderFooterPage } from './headerFooter';

  /** The site's original menu items, rendered with the same header styles (static example). */
  const { t, siteNav } = createHeaderFooterPage();
  let open = $state<number | null>(null);
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <h3>{t('original')}</h3>
  <div class="site-header site-header-demo" role="presentation">
    <div class="header-inner">
      <span class="brand"><Logo /></span>
      <nav class="main-nav" aria-label={t('original')}>
        <ul class="nav-list">
          {#each siteNav as n, i (n.label + i)}
            {#if n.children?.length}
              <li class="nav-item has-sub">
                <button type="button" class="nav-link" aria-haspopup="true" aria-expanded={open === i} aria-current={i === 0 ? 'page' : undefined} onclick={() => (open = open === i ? null : i)}>
                  {n.label}<Icon name="chevron" />
                </button>
                <ul class="sub-menu">{#each n.children as c, j (c + j)}<li><a href="#top" onclick={(e) => e.preventDefault()}>{c}</a></li>{/each}</ul>
              </li>
            {:else}
              <li class="nav-item"><a class="nav-link" href="#top" aria-current={i === 0 ? 'page' : undefined} onclick={(e) => e.preventDefault()}>{n.label}</a></li>
            {/if}
          {/each}
        </ul>
      </nav>
    </div>
  </div>
</PageShell>
