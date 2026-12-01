import { Spinner } from '../../components/Spinner/Spinner';
import { Button } from '../../components/Buttons/Button';
import { PageShell, Demo } from '../Section';
import { useSpinnerPage } from './useSpinnerPage';

export default function SpinnerPage() {
  const { t, overlay, busy, buttonLoad } = useSpinnerPage();
  const l = t('common:loading');
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <Demo title={t('inline')} row>
        <Spinner size="sm" label={l} /><Spinner label={l} /><Spinner size="lg" label={l} /><Spinner color="accent" label={l} /><Spinner color="secondary" label={l} /><Spinner variant="dots" label={l} />
      </Demo>
      <Demo row>
        <Button onClick={overlay}>{t('overlay')}</Button>
        <Button appearance="outline" loading={busy} onClick={buttonLoad}>{t('button')}</Button>
      </Demo>
    </PageShell>
  );
}
