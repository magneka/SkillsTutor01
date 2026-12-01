import { Tabs } from '../../components/Tabs/Tabs';
import { PageShell, Demo } from '../Section';
import { useTabsPage } from './useTabsPage';

export default function TabsPage() {
  const { t, items } = useTabsPage();
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <Demo title={t('underline')}><Tabs label={t('underline')} items={items} /></Demo>
      <Demo title={t('bordered')}><Tabs label={t('bordered')} items={items} variant="bordered" /></Demo>
      <Demo title={t('primary')}><Tabs label={t('primary')} items={items} variant="bordered" color="primary" /></Demo>
      <Demo title={t('filled')}><Tabs label={t('filled')} items={items} variant="filled" /></Demo>
      <Demo title={t('pills')}><Tabs label={t('pills')} items={items} variant="pills" /></Demo>
    </PageShell>
  );
}
