<script setup lang="ts">
import Button from '../../components/Buttons/Button.vue';
import ConfirmDialog from '../../components/Modal/ConfirmDialog.vue';
import Modal from '../../components/Modal/Modal.vue';
import TextField from '../../components/Forms/TextField.vue';
import SelectField from '../../components/Forms/SelectField.vue';
import FormAlert from '../../components/Forms/FormAlert.vue';
import Row from '../../components/Grid/Row.vue';
import Col from '../../components/Grid/Col.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useModalsPage } from './useModalsPage';

const { t, open, close, form, field, submit, cancelForm, errorCount } = useModalsPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <Demo row>
      <Button @click="open = 'okcancel'">{{ t('okcancel') }}</Button>
      <Button variant="danger" @click="open = 'confirm'">{{ t('confirm') }}</Button>
      <Button variant="info" @click="open = 'alert'">{{ t('alert') }}</Button>
      <Button appearance="outline" @click="open = 'form'">{{ t('form') }}</Button>
    </Demo>
    <ConfirmDialog :open="open === 'okcancel'" :title="t('saveT')" :message="t('saveM')" @confirm="close('ok')" @cancel="close('cancel')" />
    <ConfirmDialog :open="open === 'confirm'" kind="danger" icon="trash" :title="t('deleteT')" :message="t('deleteM')" :confirm-label="t('common:actions.delete')"
      @confirm="close('delete')" @cancel="close('cancel')" />
    <ConfirmDialog :open="open === 'alert'" alert kind="info" icon="alert" :title="t('alertT')" :message="t('alertM')" @confirm="close('ok')" @cancel="close('escape')" />
    <Modal :open="open === 'form'" size="lg" :title="t('inviteT')" @close="cancelForm">
      <form novalidate @submit.prevent="submit">
        <FormAlert :count="errorCount" />
        <Row>
          <Col :xs="12" :md="6"><TextField v-bind="field('name')" :label="t('name')" required :help="t('nameH')" /></Col>
          <Col :xs="12" :md="6"><TextField v-bind="field('email')" :label="t('email')" type="email" required :help="t('emailH')" /></Col>
          <Col :xs="12"><SelectField v-bind="field('role')" :label="t('role')" required :placeholder="t('choose')" :help="t('roleH')"
            :options="['viewer', 'editor', 'admin'].map((r) => ({ value: r, label: t(`r.${r}`) }))" /></Col>
        </Row>
        <div class="modal-footer" style="margin: 0 calc(-1 * var(--space-5)) calc(-1 * var(--space-5))">
          <Button appearance="ghost" @click="cancelForm">{{ t('common:actions.cancel') }}</Button>
          <Button appearance="outline" @click="form.reset">{{ t('common:actions.reset') }}</Button>
          <Button type="submit" :disabled="!form.isValid">{{ t('common:actions.save') }}</Button>
        </div>
      </form>
    </Modal>
  </PageShell>
</template>
