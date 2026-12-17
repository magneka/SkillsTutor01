<script lang="ts">
  import Board from '../../lib/components/Board/Board.svelte';
  import PageShell from '../PageShell.svelte';
  import Demo from '../Demo.svelte';
  import { createBoardPage } from './board.svelte';

  const page = createBoardPage();
  const { t } = page;
</script>

<PageShell title={t('title')} intro={t('intro')}>
  <p>{t('keyboard')}</p>
  <Demo>
    <Board columns={page.columns} cards={page.cards} groupBy={page.groupBy} collapsed={page.collapsed} filter={page.filter} locale={page.locale}
      epicName={page.epicName} onMove={page.onMove} onRestore={page.onRestore} onGroupBy={page.onGroupBy} onToggleLane={page.onToggleLane}
      onCollapse={page.onCollapse} onFilter={page.onFilter} />
  </Demo>
</PageShell>
