import { Button } from '../../components/Buttons/Button';
import { ConfirmDialog } from '../../components/Modal/ConfirmDialog';
import { Modal } from '../../components/Modal/Modal';
import { TextField, SelectField } from '../../components/Forms/Field';
import { FormAlert } from '../../components/Forms/FormAlert';
import { Row, Col } from '../../components/Grid/Grid';
import { PageShell, Demo } from '../Section';
import { useModalsPage } from './useModalsPage';

export default function ModalsPage() {
  const { t, open, setOpen, close, form, err, submit, cancelForm, errorCount } = useModalsPage();
  const v = form.values;
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <Demo row>
        <Button onClick={() => setOpen('okcancel')}>{t('okcancel')}</Button>
        <Button variant="danger" onClick={() => setOpen('confirm')}>{t('confirm')}</Button>
        <Button variant="info" onClick={() => setOpen('alert')}>{t('alert')}</Button>
        <Button appearance="outline" onClick={() => setOpen('form')}>{t('form')}</Button>
      </Demo>
      <ConfirmDialog open={open === 'okcancel'} title={t('saveT')} message={t('saveM')} onConfirm={() => close('ok')} onCancel={() => close('cancel')} />
      <ConfirmDialog open={open === 'confirm'} kind="danger" icon="trash" title={t('deleteT')} message={t('deleteM')} confirmLabel={t('common:actions.delete')}
        onConfirm={() => close('delete')} onCancel={() => close('cancel')} />
      <ConfirmDialog open={open === 'alert'} alert kind="info" icon="alert" title={t('alertT')} message={t('alertM')} onConfirm={() => close('ok')} onCancel={() => close('escape')} />
      <Modal open={open === 'form'} size="lg" title={t('inviteT')} onClose={cancelForm}>
        <form noValidate onSubmit={submit}>
          <FormAlert count={errorCount} />
          <Row>
            <Col xs={12} md={6}><TextField label={t('name')} required help={t('nameH')} error={err('name')} value={v.name} onChange={(x) => form.setValue('name', x)} /></Col>
            <Col xs={12} md={6}><TextField label={t('email')} type="email" required help={t('emailH')} error={err('email')} value={v.email} onChange={(x) => form.setValue('email', x)} /></Col>
            <Col xs={12}><SelectField label={t('role')} required placeholder={t('choose')} help={t('roleH')} error={err('role')} value={v.role} onChange={(x) => form.setValue('role', x as string)}
              options={['viewer', 'editor', 'admin'].map((r) => ({ value: r, label: t(`r.${r}`) }))} /></Col>
          </Row>
          <div className="modal-footer" style={{ margin: '0 calc(-1 * var(--space-5)) calc(-1 * var(--space-5))' }}>
            <Button appearance="ghost" onClick={cancelForm}>{t('common:actions.cancel')}</Button>
            <Button appearance="outline" onClick={form.reset}>{t('common:actions.reset')}</Button>
            <Button type="submit" disabled={!form.isValid}>{t('common:actions.save')}</Button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
