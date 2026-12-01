<script lang="ts">
  import Jumbotron from '../../lib/components/Panels/Jumbotron.svelte';
  import Panel from '../../lib/components/Panels/Panel.svelte';
  import Button from '../../lib/components/Buttons/Button.svelte';
  import Row from '../../lib/components/Grid/Row.svelte';
  import Col from '../../lib/components/Grid/Col.svelte';
  import Link from '../../lib/router/Link.svelte';
  import { navigate } from '../../lib/router/router.svelte';
  import { createHomePage } from './home';

  const { t, brand, pages } = createHomePage();
</script>

<Jumbotron full variant="soft" eyebrow={t('eyebrow')} title={t('title', { name: brand.name })}>
  {brand.tagline}
  {#snippet actions()}
    <Button size="lg" iconRight="arrow" onclick={() => navigate('/colors')}>{t('explore')}</Button>
    <Button size="lg" appearance="outline" onclick={() => navigate('/buttons')}>{t('components')}</Button>
  {/snippet}
</Jumbotron>
<div class="container-xl page">
  <h2>{t('overview')}</h2>
  <Row g={4} class="home-cards">
    {#each pages as p (p.key)}
      <Col xs={12} sm={6} lg={4}>
        <Link to={p.path} current={false}><Panel title={t(`common:menu.${p.key}`)}>{t(`desc.${p.key}`)}</Panel></Link>
      </Col>
    {/each}
  </Row>
</div>
