<script setup lang="ts">
import Swatch from '../../components/Colors/Swatch.vue';
import ScaleStrip from '../../components/Colors/ScaleStrip.vue';
import SurfaceSwatch from '../../components/Colors/SurfaceSwatch.vue';
import SimpleTable from '../../components/Table/SimpleTable.vue';
import Row from '../../components/Grid/Row.vue';
import Col from '../../components/Grid/Col.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useColorsPage } from './useColorsPage';

const { t, brand, neutrals, semantic, surfaces, sources, colors, source, space, radii } = useColorsPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <h3>{{ t('brand') }}</h3>
    <div class="swatch-group"><Swatch v-for="n in brand" :key="n" :token="n" :label="t(`n.${n}`)" /></div>
    <h3>{{ t('scales') }}</h3>
    <ScaleStrip v-for="n in ['primary', 'secondary', 'accent']" :key="n" :name="n" />
    <h3>{{ t('neutral') }}</h3>
    <div class="swatch-group"><Swatch v-for="n in neutrals" :key="n" :token="n" :label="t(`n.${n}`)" /></div>
    <div class="swatch-group"><Swatch v-for="n in semantic" :key="n" :token="n" :label="t(`n.${n}`)" /></div>
    <template v-if="surfaces.length">
      <h3>{{ t('surfaces') }}</h3>
      <p class="text-muted">{{ t('surfacesIntro') }}</p>
      <Row :g="3" class="mb-5">
        <Col v-for="(s, i) in surfaces" :key="s.className" :xs="12" :sm="6" :lg="3">
          <SurfaceSwatch :surface="s.className" :label="s.label ?? `${s.kind} ${i + 1}`" :kind="s.kind" :bg="s.bg" :fg="s.fg" />
        </Col>
      </Row>
    </template>
    <template v-if="sources.length">
      <h3>{{ t('sources') }}</h3>
      <SimpleTable variant="table-sm" :caption="t('sources')" :head="[t('token'), 'Hex', t('how')]" :rows="sources.map(([k, how]) => [k, colors[k] ?? '', how])">
        <template #cell="{ value, col }"><code v-if="col === 0">--{{ value }}</code><template v-else>{{ value }}</template></template>
      </SimpleTable>
      <p v-if="source" class="text-muted small">{{ source }}</p>
    </template>
    <Demo :title="t('spacing')">
      <div v-for="(px, i) in space" :key="px" class="space-row"><span style="width: 90px">--space-{{ i + 1 }}</span><i :style="{ width: `${px}px` }" />{{ px }}px</div>
    </Demo>
    <Demo :title="t('radius')" row>
      <div v-for="r in radii" :key="r" class="radius-box" :style="{ borderRadius: r }">{{ r.replace(/var\(|\)/g, '') }}</div>
    </Demo>
  </PageShell>
</template>
