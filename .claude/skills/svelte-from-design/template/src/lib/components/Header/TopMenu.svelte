<script lang="ts">
  import { NAV, isGroup, type NavEntry } from '../../../navigation';
  import { config } from '../../theme/config';
  import { t } from '../../i18n/i18n.svelte';
  import { toast } from '../../stores/ui.svelte';
  import { router } from '../../router/router.svelte';
  import Link from '../../router/Link.svelte';
  import Icon from '../Icon/Icon.svelte';
  import Logo from './Logo.svelte';
  import LanguageSwitcher from './LanguageSwitcher.svelte';
  import './Header.css';

  /** Sticky header in the site's own menu style. It routes between the design-system pages. */
  let { entries = NAV }: { entries?: NavEntry[] } = $props();
  let open = $state<string | null>(null);
  let mobile = $state(false);
  let nav = $state<HTMLElement>();

  $effect(() => { void router.path; open = null; mobile = false; });
  $effect(() => {
    const close = (e: MouseEvent) => { if (!nav?.contains(e.target as Node)) open = null; };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') open = null; };
    document.addEventListener('click', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc); };
  });

  const search = (e: SubmitEvent & { currentTarget: HTMLFormElement }) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q') as string;
    toast.info(t('app.searchToast', { q: q || '…' }));
  };
</script>

<header class="site-header" id="top">
  <div class="container-xl header-inner">
    <Link class="brand" to="/" current={false} aria-label="{config.brand.name} – {t('app.home')}"><Logo /></Link>
    <button type="button" class="nav-toggle" aria-expanded={mobile} aria-controls="main-nav" aria-label={t('app.openMenu')} onclick={() => (mobile = !mobile)}>
      <Icon name="menu" />
    </button>
    <nav id="main-nav" bind:this={nav} class={['main-nav', mobile && 'open']} aria-label={t('app.designSystem')}>
      <ul class="nav-list">
        {#each entries as e (e.key)}
          {#if isGroup(e)}
            <li class="nav-item has-sub">
              <button type="button" class="nav-link" aria-haspopup="true" aria-expanded={open === e.key}
                aria-current={e.children.some((c) => router.isActive(c.path)) ? 'page' : undefined}
                onclick={() => (open = open === e.key ? null : e.key)}>
                {t(`menu.${e.key}`)}<Icon name="chevron" />
              </button>
              <ul class="sub-menu">
                {#each e.children as c (c.key)}<li><Link to={c.path}>{t(`menu.${c.key}`)}</Link></li>{/each}
              </ul>
            </li>
          {:else}
            <li class="nav-item"><Link class="nav-link" to={e.path}>{t(`menu.${e.key}`)}</Link></li>
          {/if}
        {/each}
      </ul>
      <LanguageSwitcher />
      <form class="nav-search" role="search" onsubmit={search}>
        <input type="search" name="q" placeholder={t('app.search')} aria-label={t('app.search')} />
        <button type="submit" aria-label={t('app.search')}><Icon name="search" /></button>
      </form>
    </nav>
  </div>
</header>
