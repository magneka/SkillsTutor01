<script lang="ts">
  import Row from '../../lib/components/Grid/Row.svelte';
  import Col from '../../lib/components/Grid/Col.svelte';
  import SimpleTable from '../../lib/components/Table/SimpleTable.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createGridPage } from './grid';

  const { t, tiers } = createGridPage();
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <div class="grid-demo">
    <SimpleTable variant="table-sm" caption={t('title')} head={[t('tier'), t('min'), t('prefix'), t('container')]} rows={tiers} />
    <Demo title={t('spans')}>
      <Row g={2}>{#each Array(12) as _, i (i)}<Col xs={1}><div>1</div></Col>{/each}</Row>
      <Row>{#each [1, 2, 3] as i (i)}<Col md={4}><div>md-4</div></Col>{/each}</Row>
      <Row>{#each [1, 2] as i (i)}<Col sm={6}><div>sm-6</div></Col>{/each}</Row>
    </Demo>
    <Demo title={t('responsive')}>
      <Row>{#each [1, 2, 3, 4] as i (i)}<Col xs={12} md={6} lg={3}><div>12 / md-6 / lg-3</div></Col>{/each}</Row>
    </Demo>
    <Demo title={t('auto')}>
      <Row><Col><div>col</div></Col><Col><div>col</div></Col><Col xs="auto"><div>col-auto</div></Col><Col><div>col</div></Col></Row>
      <Row><Col md={4}><div>md-4</div></Col><Col md={4} offsetMd={4}><div>md-4 offset-md-4</div></Col></Row>
      <Row><Col md={6} offsetMd={3}><div>md-6 offset-md-3</div></Col></Row>
      <Row><Col md={8}><div>md-8<Row class="nested-demo mt-3 mb-0"><Col xs={6}><div>6</div></Col><Col xs={6}><div>6</div></Col></Row></div></Col><Col md={4}><div>md-4</div></Col></Row>
    </Demo>
    <Demo title={t('gutters')}>
      <Row g={0}>{#each [1, 2, 3] as i (i)}<Col xs={4}><div>g-0</div></Col>{/each}</Row>
      <Row g={3}>{#each [1, 2, 3] as i (i)}<Col xs={4}><div>g-3</div></Col>{/each}</Row>
      <Row gx={5} gy={2}>{#each [1, 2, 3, 4] as i (i)}<Col xs={6}><div>gx-5 gy-2</div></Col>{/each}</Row>
    </Demo>
  </div>
</PageShell>
