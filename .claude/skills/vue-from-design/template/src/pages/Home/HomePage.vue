<script setup lang="ts">
import { useRouter } from 'vue-router';
import Jumbotron from '../../components/Panels/Jumbotron.vue';
import Panel from '../../components/Panels/Panel.vue';
import Button from '../../components/Buttons/Button.vue';
import Row from '../../components/Grid/Row.vue';
import Col from '../../components/Grid/Col.vue';
import { useHomePage } from './useHomePage';

const { t, brand, pages } = useHomePage();
const router = useRouter();
</script>

<template>
  <Jumbotron full variant="soft" :eyebrow="t('eyebrow')" :title="t('title', { name: brand.name })">
    {{ brand.tagline }}
    <template #actions>
      <Button size="lg" icon-right="arrow" @click="router.push('/colors')">{{ t('explore') }}</Button>
      <Button size="lg" appearance="outline" @click="router.push('/buttons')">{{ t('components') }}</Button>
    </template>
  </Jumbotron>
  <div class="container-xl page">
    <h2>{{ t('overview') }}</h2>
    <Row :g="4" class="home-cards">
      <Col v-for="p in pages" :key="p.key" :xs="12" :sm="6" :lg="4">
        <RouterLink :to="p.path" active-class="" exact-active-class=""><Panel :title="t(`common:menu.${p.key}`)">{{ t(`desc.${p.key}`) }}</Panel></RouterLink>
      </Col>
    </Row>
  </div>
</template>
