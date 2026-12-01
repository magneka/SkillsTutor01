<script lang="ts">
  import Panel from '../../lib/components/Panels/Panel.svelte';
  import Alert from '../../lib/components/Panels/Alert.svelte';
  import Jumbotron from '../../lib/components/Panels/Jumbotron.svelte';
  import Button from '../../lib/components/Buttons/Button.svelte';
  import ProgressBar from '../../lib/components/Dashboard/ProgressBar.svelte';
  import Row from '../../lib/components/Grid/Row.svelte';
  import Col from '../../lib/components/Grid/Col.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createPanelsPage } from './panels';

  const { t, variants, siteCards, siteBands, notify } = createPanelsPage();
  const plain = (v: string) => ['edge', 'dashed'].includes(v);
</script>

{#snippet profileFooter()}
  <div class="d-flex justify-between align-center flex-wrap gap-2"><span>{t('updated')}</span><Button size="sm">{t('edit')}</Button></div>
{/snippet}

<PageShell title={t('title')} intro={t('intro')}>
  <Demo title={t('styles')}>
    <Row g={4}>
      {#each variants as v (v)}
        <Col xs={12} md={6} lg={4}>
          <Panel variant={v} title={plain(v) ? undefined : v} footer={v === 'default' || v === 'dark' ? t('footer') : undefined}>
            {#if plain(v)}<h4>{v}</h4>{/if}<p>{t('body')}</p>
          </Panel>
        </Col>
      {/each}
    </Row>
  </Demo>
  <Demo title={t('gridIn')}>
    <Panel variant="thick" icon="user" title={t('profile')} footer={profileFooter}>
      <Row g={4}>
        <Col xs={12} md={4}><h4>{t('contact')}</h4><p>Kari Nordmann<br />kari@example.com</p></Col>
        <Col xs={12} md={4}><h4>{t('plan')}</h4><p><span class="badge">Business</span></p></Col>
        <Col xs={12} md={4}><h4>{t('usage')}</h4><ProgressBar value={72} label={t('used')} /></Col>
      </Row>
    </Panel>
  </Demo>
  {#if siteCards.length}
    <Demo title={t('site')}>
      <Row g={4}>{#each siteCards as s (s.n)}<Col xs={12} md={6} lg={4}><Panel surface={s.n} title={s.label ?? `Card ${s.n}`}><p>{t('siteText')} <code>.surface-{s.n}</code></p></Panel></Col>{/each}</Row>
    </Demo>
  {/if}
  <Demo title={t('alerts')}>
    <Alert type="info" title={t('a.infoT')}>{t('a.info')}</Alert>
    <Alert type="success" title={t('a.successT')}>{t('a.success')}</Alert>
    <Alert type="warning" title={t('a.warningT')}>{t('a.warning')}</Alert>
    <Alert type="danger" title={t('a.dangerT')} dismissible>{t('a.danger')}</Alert>
    <Alert type="primary" dismissible>{t('a.primary')}</Alert>
  </Demo>
  <Demo title={t('toasts')} row>
    <Button variant="secondary" onclick={() => notify('info')}>{t('b.info')}</Button>
    <Button variant="success" onclick={() => notify('success')}>{t('b.success')}</Button>
    <Button variant="danger" onclick={() => notify('error')}>{t('b.error')}</Button>
  </Demo>
  <Demo title={t('jumbos')}>
    <Jumbotron title={t('j.primary')}>
      {t('j.text')}
      {#snippet actions()}<Button size="lg" variant="accent">{t('j.start')}</Button>{/snippet}
    </Jumbotron>
    <Jumbotron variant="secondary" title={t('j.secondary')}>{t('j.text')}</Jumbotron>
    <Row g={4}>
      <Col xs={12} md={6}><Jumbotron variant="accent" size="sm" class="mb-0" title={t('j.accent')} /></Col>
      <Col xs={12} md={6}><Jumbotron variant="outline" size="sm" class="mb-0" title={t('j.outline')} /></Col>
    </Row>
    <Jumbotron variant="gradient" class="mt-4" title={t('j.gradient')}>{t('j.text')}</Jumbotron>
  </Demo>
  {#if siteBands.length}
    <Demo title={t('siteBands')}>
      {#each siteBands as s (s.n)}<Jumbotron size="sm" surface={s.n} title={s.label ?? `Section ${s.n}`}>{t('siteBandText')}</Jumbotron>{/each}
    </Demo>
  {/if}
</PageShell>
