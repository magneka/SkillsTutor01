<script setup lang="ts">
import Panel from '../../components/Panels/Panel.vue';
import Alert from '../../components/Panels/Alert.vue';
import Jumbotron from '../../components/Panels/Jumbotron.vue';
import Button from '../../components/Buttons/Button.vue';
import ProgressBar from '../../components/Dashboard/ProgressBar.vue';
import Row from '../../components/Grid/Row.vue';
import Col from '../../components/Grid/Col.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { usePanelsPage } from './usePanelsPage';

const { t, variants, siteCards, siteBands, notify } = usePanelsPage();
const plain = (v: string) => v === 'edge' || v === 'dashed';
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <Demo :title="t('styles')">
      <Row :g="4">
        <Col v-for="v in variants" :key="v" :xs="12" :md="6" :lg="4">
          <Panel :variant="v" :title="plain(v) ? undefined : v" :footer="v === 'default' || v === 'dark' ? t('footer') : undefined">
            <h4 v-if="plain(v)">{{ v }}</h4><p>{{ t('body') }}</p>
          </Panel>
        </Col>
      </Row>
    </Demo>
    <Demo :title="t('gridIn')">
      <Panel variant="thick" icon="user" :title="t('profile')">
        <Row :g="4">
          <Col :xs="12" :md="4"><h4>{{ t('contact') }}</h4><p>Kari Nordmann<br />kari@example.com</p></Col>
          <Col :xs="12" :md="4"><h4>{{ t('plan') }}</h4><p><span class="badge">Business</span></p></Col>
          <Col :xs="12" :md="4"><h4>{{ t('usage') }}</h4><ProgressBar :value="72" :label="t('used')" /></Col>
        </Row>
        <template #footer>
          <div class="d-flex justify-between align-center flex-wrap gap-2"><span>{{ t('updated') }}</span><Button size="sm">{{ t('edit') }}</Button></div>
        </template>
      </Panel>
    </Demo>
    <Demo v-if="siteCards.length" :title="t('site')">
      <Row :g="4">
        <Col v-for="s in siteCards" :key="s.n" :xs="12" :md="6" :lg="4">
          <Panel :surface="s.n" :title="s.label ?? `Card ${s.n}`"><p>{{ t('siteText') }} <code>.surface-{{ s.n }}</code></p></Panel>
        </Col>
      </Row>
    </Demo>
    <Demo :title="t('alerts')">
      <Alert type="info" :title="t('a.infoT')">{{ t('a.info') }}</Alert>
      <Alert type="success" :title="t('a.successT')">{{ t('a.success') }}</Alert>
      <Alert type="warning" :title="t('a.warningT')">{{ t('a.warning') }}</Alert>
      <Alert type="danger" :title="t('a.dangerT')" dismissible>{{ t('a.danger') }}</Alert>
      <Alert type="primary" dismissible>{{ t('a.primary') }}</Alert>
    </Demo>
    <Demo :title="t('toasts')" row>
      <Button variant="secondary" @click="notify('info')">{{ t('b.info') }}</Button>
      <Button variant="success" @click="notify('success')">{{ t('b.success') }}</Button>
      <Button variant="danger" @click="notify('error')">{{ t('b.error') }}</Button>
    </Demo>
    <Demo :title="t('jumbos')">
      <Jumbotron :title="t('j.primary')">{{ t('j.text') }}<template #actions><Button size="lg" variant="accent">{{ t('j.start') }}</Button></template></Jumbotron>
      <Jumbotron variant="secondary" :title="t('j.secondary')">{{ t('j.text') }}</Jumbotron>
      <Row :g="4">
        <Col :xs="12" :md="6"><Jumbotron variant="accent" size="sm" class="mb-0" :title="t('j.accent')" /></Col>
        <Col :xs="12" :md="6"><Jumbotron variant="outline" size="sm" class="mb-0" :title="t('j.outline')" /></Col>
      </Row>
      <Jumbotron variant="gradient" class="mt-4" :title="t('j.gradient')">{{ t('j.text') }}</Jumbotron>
    </Demo>
    <Demo v-if="siteBands.length" :title="t('siteBands')">
      <Jumbotron v-for="s in siteBands" :key="s.n" size="sm" :surface="s.n" :title="s.label ?? `Section ${s.n}`">{{ t('siteBandText') }}</Jumbotron>
    </Demo>
  </PageShell>
</template>
