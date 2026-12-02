<script setup lang="ts">
import TextField from '../../components/Forms/TextField.vue';
import SelectField from '../../components/Forms/SelectField.vue';
import TextAreaField from '../../components/Forms/TextAreaField.vue';
import ChoiceGroup from '../../components/Forms/ChoiceGroup.vue';
import DualList from '../../components/Forms/DualList.vue';
import FormAlert from '../../components/Forms/FormAlert.vue';
import Button from '../../components/Buttons/Button.vue';
import Row from '../../components/Grid/Row.vue';
import Col from '../../components/Grid/Col.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useFormsPage, PEOPLE, COLUMNS } from './useFormsPage';

const { t, form, field, submit, reset, cancel, errorCount, columns } = useFormsPage();
const noop = () => {};
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <div class="demo mb-5" style="border-radius: var(--radius-lg)">
      <form novalidate @submit.prevent="submit">
        <FormAlert :count="errorCount" />
        <Row>
          <Col :xs="12" :md="6"><TextField v-bind="field('name')" :label="t('name')" required :help="t('nameH')" autocomplete="name" /></Col>
          <Col :xs="12" :md="6"><TextField v-bind="field('email')" :label="t('email')" type="email" required :help="t('emailH')" autocomplete="email" /></Col>
          <Col :xs="12" :md="6"><TextField v-bind="field('password')" :label="t('password')" type="password" required :help="t('passwordH')" autocomplete="new-password" /></Col>
          <Col :xs="12" :md="6"><TextField v-bind="field('phone')" :label="t('phone')" type="tel" :help="t('phoneH')" /></Col>
          <Col :xs="12" :md="4"><TextField v-bind="field('team')" :label="t('team')" type="number" min="1" max="500" :help="t('teamH')" /></Col>
          <Col :xs="12" :md="4"><TextField v-bind="field('start')" :label="t('start')" type="date" required :help="t('startH')" /></Col>
          <Col :xs="12" :md="4"><TextField v-bind="field('website')" :label="t('website')" type="url" placeholder="https://" :help="t('websiteH')" /></Col>
          <Col :xs="12" :md="6"><SelectField v-bind="field('country')" :label="t('country')" required :placeholder="t('choose')" :help="t('countryH')"
            :options="['no', 'se', 'dk', 'fi'].map((c) => ({ value: c, label: t(`c.${c}`) }))" /></Col>
          <Col :xs="12" :md="6"><SelectField v-bind="field('skills')" :label="t('skills')" multiple :help="t('skillsH')"
            :options="['Design', 'Frontend', 'Backend', 'Data', 'DevOps'].map((x) => ({ value: x, label: x }))" /></Col>
          <Col :xs="12"><DualList v-bind="field('members')" :label="t('members')" required :labels="[t('people'), t('teamList')]" :help="t('membersH')"
            :options="PEOPLE.map((p) => ({ value: p, label: p }))" @blur="form.touch('members')" /></Col>
          <Col :xs="12"><TextAreaField v-bind="field('message')" :label="t('message')" required :help="t('messageH')" /></Col>
          <Col :xs="12" :md="4"><ChoiceGroup v-bind="field('contact')" type="radio" :legend="t('contact')" required :help="t('contactH')"
            :options="['email', 'phone', 'none'].map((c) => ({ value: c, label: t(`ct.${c}`) }))" /></Col>
          <Col :xs="12" :md="4"><ChoiceGroup v-bind="field('interests')" type="checkbox" :legend="t('interests')"
            :options="['news', 'events', 'product'].map((c) => ({ value: c, label: t(`i.${c}`) }))" /></Col>
          <Col :xs="12" :md="4">
            <ChoiceGroup v-bind="field('prefs')" type="switch" :legend="t('prefs')" :options="[{ value: 'dark', label: t('dark') }]" />
            <ChoiceGroup v-bind="field('terms')" type="checkbox" :legend="t('terms')" required :options="[{ value: 'yes', label: t('terms') }]" />
          </Col>
        </Row>
        <div class="d-flex gap-3 flex-wrap">
          <Button type="submit" :disabled="!form.isValid">{{ t('common:actions.save') }}</Button>
          <Button appearance="outline" @click="reset">{{ t('common:actions.reset') }}</Button>
          <Button appearance="ghost" @click="cancel">{{ t('common:actions.cancel') }}</Button>
        </div>
      </form>
    </div>
    <Demo :title="t('dualTitle')">
      <p>{{ t('dualIntro') }}</p>
      <Row>
        <Col :xs="12" :lg="6"><DualList v-model="columns" :label="t('cols')" ordered :labels="[t('hidden'), t('shown')]" :help="t('colsH')"
          :options="[...COLUMNS.map((c) => ({ value: c, label: t(`col.${c}`), locked: c === 'id' })), { value: 'salary', label: t('col.salary'), disabled: true }]" /></Col>
        <Col :xs="12" :lg="6"><DualList :model-value="['write', 'share']" :label="t('perms')" disabled :labels="[t('availableP'), t('granted')]" :help="t('permsH')"
          :options="['read', 'write', 'delete', 'share', 'admin'].map((p) => ({ value: p, label: t(`perm.${p}`) }))" /></Col>
      </Row>
    </Demo>
    <Demo :title="t('states')">
      <Row>
        <Col :xs="12" :md="6"><TextField :label="t('username')" required :help="t('usernameH')" :error="t('common:form.minLength', { n: 3 })" model-value="ab" /></Col>
        <Col :xs="12" :md="6"><TextField :label="t('org')" disabled :help="t('orgH')" :model-value="t('orgV')" /></Col>
        <Col :xs="12" :md="6"><SelectField :label="t('planL')" disabled :help="t('planH')" model-value="b" :options="[{ value: 'b', label: 'Business' }]" /></Col>
        <Col :xs="12" :md="6"><ChoiceGroup type="checkbox" :legend="t('interests')" disabled :model-value="['news']" :options="[{ value: 'news', label: t('i.news') }]" @update:model-value="noop" /></Col>
      </Row>
    </Demo>
  </PageShell>
</template>
