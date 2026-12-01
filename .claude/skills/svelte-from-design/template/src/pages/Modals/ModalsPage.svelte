<script lang="ts">
  import Button from '../../lib/components/Buttons/Button.svelte';
  import ConfirmDialog from '../../lib/components/Modal/ConfirmDialog.svelte';
  import Modal from '../../lib/components/Modal/Modal.svelte';
  import TextField from '../../lib/components/Forms/TextField.svelte';
  import SelectField from '../../lib/components/Forms/SelectField.svelte';
  import FormAlert from '../../lib/components/Forms/FormAlert.svelte';
  import Row from '../../lib/components/Grid/Row.svelte';
  import Col from '../../lib/components/Grid/Col.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createModalsPage } from './modals.svelte';

  const page = createModalsPage();
  const { t, form, err } = page;
  const v = $derived(form.values);
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <Demo row>
    <Button onclick={() => page.setOpen('okcancel')}>{t('okcancel')}</Button>
    <Button variant="danger" onclick={() => page.setOpen('confirm')}>{t('confirm')}</Button>
    <Button variant="info" onclick={() => page.setOpen('alert')}>{t('alert')}</Button>
    <Button appearance="outline" onclick={() => page.setOpen('form')}>{t('form')}</Button>
  </Demo>
  <ConfirmDialog open={page.open === 'okcancel'} title={t('saveT')} message={t('saveM')} onConfirm={() => page.close('ok')} onCancel={() => page.close('cancel')} />
  <ConfirmDialog open={page.open === 'confirm'} kind="danger" icon="trash" title={t('deleteT')} message={t('deleteM')} confirmLabel={t('common:actions.delete')}
    onConfirm={() => page.close('delete')} onCancel={() => page.close('cancel')} />
  <ConfirmDialog open={page.open === 'alert'} alert kind="info" icon="alert" title={t('alertT')} message={t('alertM')} onConfirm={() => page.close('ok')} onCancel={() => page.close('escape')} />
  <Modal open={page.open === 'form'} size="lg" title={t('inviteT')} onClose={page.cancelForm}>
    <form novalidate onsubmit={page.submit}>
      <FormAlert count={form.errorCount} />
      <Row>
        <Col xs={12} md={6}><TextField label={t('name')} required help={t('nameH')} error={err('name')} value={v.name} onChange={(x) => form.setValue('name', x)} /></Col>
        <Col xs={12} md={6}><TextField label={t('email')} type="email" required help={t('emailH')} error={err('email')} value={v.email} onChange={(x) => form.setValue('email', x)} /></Col>
        <Col xs={12}><SelectField label={t('role')} required placeholder={t('choose')} help={t('roleH')} error={err('role')} value={v.role} onChange={(x) => form.setValue('role', x as string)}
          options={['viewer', 'editor', 'admin'].map((r) => ({ value: r, label: t(`r.${r}`) }))} /></Col>
      </Row>
      <div class="modal-footer" style="margin:0 calc(-1 * var(--space-5)) calc(-1 * var(--space-5))">
        <Button appearance="ghost" onclick={page.cancelForm}>{t('common:actions.cancel')}</Button>
        <Button appearance="outline" onclick={form.reset}>{t('common:actions.reset')}</Button>
        <Button type="submit" disabled={!form.isValid}>{t('common:actions.save')}</Button>
      </div>
    </form>
  </Modal>
</PageShell>
