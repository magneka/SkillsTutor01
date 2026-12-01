import { Button } from '../../components/Buttons/Button';
import { ButtonGroup } from '../../components/Buttons/ButtonGroup';
import { PageShell, Demo } from '../Section';
import { useButtonsPage } from './useButtonsPage';

export default function ButtonsPage() {
  const { t, variants, loading, fakeSave, view, setView } = useButtonsPage();
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <Demo title={t('variants')} row>
        {variants.map((v) => <Button key={v} variant={v} tooltip={t('tip', { name: v })}>{v}</Button>)}
      </Demo>
      <Demo title={t('outline')} row>
        <Button appearance="outline" tooltip={t('outlineL')}>{t('outlineL')}</Button>
        <Button appearance="outline" variant="secondary" tooltip={`${t('outlineL')} secondary`}>{t('outlineL')} secondary</Button>
        <Button appearance="outline" variant="danger" tooltip={`${t('outlineL')} danger`}>{t('outlineL')} danger</Button>
        <Button appearance="ghost" tooltip={t('ghost')}>{t('ghost')}</Button>
        <Button appearance="link" tooltip={t('link')}>{t('link')}</Button>
      </Demo>
      <Demo title={t('sizes')} row>
        <Button size="sm" tooltip={t('small')}>{t('small')}</Button>
        <Button tooltip={t('default')}>{t('default')}</Button>
        <Button size="lg" tooltip={t('large')}>{t('large')}</Button>
        <Button icon="plus" tooltip={t('new')}>{t('new')}</Button>
        <Button appearance="outline" iconRight="download" tooltip={t('download')}>{t('download')}</Button>
        <Button iconOnly icon="edit" aria-label={t('edit')} tooltip={t('edit')} />
        <Button iconOnly icon="trash" appearance="outline" variant="danger" aria-label={t('common:actions.delete')} tooltip={t('common:actions.delete')} />
        <Button iconOnly icon="heart" appearance="ghost" aria-label={t('fav')} tooltip={t('fav')} />
        <Button disabled>{t('disabled')}</Button>
        <Button variant="secondary" loading={loading} onClick={fakeSave} tooltip={t('loading')}>{t('loading')}</Button>
      </Demo>
      <Demo title={t('group')}>
        <ButtonGroup label={t('view')}>
          {(['day', 'week', 'month'] as const).map((v) => <Button key={v} appearance={view === v ? 'solid' : 'outline'} aria-pressed={view === v} onClick={() => setView(v)} tooltip={t(v)}>{t(v)}</Button>)}
        </ButtonGroup>
        <Button block className="mt-4" tooltip={t('full')}>{t('full')}</Button>
      </Demo>
    </PageShell>
  );
}
