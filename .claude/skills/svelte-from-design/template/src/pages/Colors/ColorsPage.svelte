<script lang="ts">
  import Swatch from '../../lib/components/Colors/Swatch.svelte';
  import ScaleStrip from '../../lib/components/Colors/ScaleStrip.svelte';
  import SurfaceSwatch from '../../lib/components/Colors/SurfaceSwatch.svelte';
  import SimpleTable from '../../lib/components/Table/SimpleTable.svelte';
  import Row from '../../lib/components/Grid/Row.svelte';
  import Col from '../../lib/components/Grid/Col.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createColorsPage } from './colors';

  const { t, brand, neutrals, semantic, surfaces, sources, colors, source, space, radii } = createColorsPage();
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <h3>{t('brand')}</h3>
  <div class="swatch-group">{#each brand as n (n)}<Swatch token={n} label={t(`n.${n}`)} />{/each}</div>
  <h3>{t('scales')}</h3>
  {#each ['primary', 'secondary', 'accent'] as n (n)}<ScaleStrip name={n} />{/each}
  <h3>{t('neutral')}</h3>
  <div class="swatch-group">{#each neutrals as n (n)}<Swatch token={n} label={t(`n.${n}`)} />{/each}</div>
  <div class="swatch-group">{#each semantic as n (n)}<Swatch token={n} label={t(`n.${n}`)} />{/each}</div>
  {#if surfaces.length}
    <h3>{t('surfaces')}</h3>
    <p class="text-muted">{t('surfacesIntro')}</p>
    <Row g={3} class="mb-5">
      {#each surfaces as s, i (s.className)}<Col xs={12} sm={6} lg={3}><SurfaceSwatch className={s.className} label={s.label ?? `${s.kind} ${i + 1}`} kind={s.kind} bg={s.bg} fg={s.fg} /></Col>{/each}
    </Row>
  {/if}
  {#if sources.length}
    <h3>{t('sources')}</h3>
    <SimpleTable variant="table-sm" caption={t('sources')} head={[t('token'), 'Hex', t('how')]}
      rows={sources.map(([k, how]) => [{ text: `--${k}`, code: true }, colors[k] ?? '', how])} />
    {#if source}<p class="text-muted small">{source}</p>{/if}
  {/if}
  <Demo title={t('spacing')}>
    {#each space as px, i (px)}<div class="space-row"><span style="width:90px">--space-{i + 1}</span><i style:width="{px}px"></i>{px}px</div>{/each}
  </Demo>
  <Demo title={t('radius')} row>
    {#each radii as r (r)}<div class="radius-box" style:border-radius={r}>{r.replace(/var\(|\)/g, '')}</div>{/each}
  </Demo>
</PageShell>
