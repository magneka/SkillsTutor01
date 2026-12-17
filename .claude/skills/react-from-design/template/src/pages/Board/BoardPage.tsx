import { Board } from '../../components/Board/Board';
import { PageShell } from '../Section';
import { useBoardPage } from './useBoardPage';

export default function BoardPage() {
  const { t, ...board } = useBoardPage();
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <p>{t('keyboard')}</p>
      <div className="demo mb-5" style={{ borderRadius: 'var(--radius-lg)' }}><Board {...board} /></div>
    </PageShell>
  );
}
