<script lang="ts">
  import FontSpecimen from '../../lib/components/Typography/FontSpecimen.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createTypographyPage } from './typography';

  const { t, fonts, note, headings, code } = createTypographyPage();
</script>

<PageShell title={t('title')} intro={note}>
  {#each fonts as f (f.family)}
    <FontSpecimen family={f.family} weights={f.weights} role={f.roles.map((r) => t(`r.${r}`)).join(' · ')}
      sample={f.mono ? 'const x = await fetch(url); // 0O 1lI {}' : undefined} />
  {/each}
  <Demo title={t('headings')}>
    {#each headings as h (h)}<svelte:element this={h}>{t(h)}</svelte:element>{/each}
    <p class="lead">{t('lead')}</p>
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- translation text with <b>/<a> markup, not user input -->
    <p>{@html t('body')}</p>
    <blockquote>{t('quote')}</blockquote>
  </Demo>
  <Demo title={t('code')}>
    <pre><code>{code(t('code'))}</code></pre>
  </Demo>
</PageShell>
