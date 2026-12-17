<script lang="ts">
  import Board from '../lib/components/Board/Board.svelte';
  import { applyMove, type BoardCard, type GroupBy } from '../lib/components/Board/boardModel';

  /** Holds the board state the way a page does, for the Board component tests. */
  let { initial, onCards = () => {} }: { initial: BoardCard[]; onCards?: (c: BoardCard[]) => void } = $props();
  const COLUMNS = [{ key: 'todo', label: 'To do' }, { key: 'doing', label: 'Doing', limit: 1 }, { key: 'done', label: 'Done' }];
  // svelte-ignore state_referenced_locally (initial value only)
  let cards = $state.raw<BoardCard[]>(initial);
  let groupBy = $state<GroupBy>('assignee');
  let collapsed = $state<string[]>([]);
  let filter = $state('');
  const set = (c: BoardCard[]) => { cards = c; onCards(c); };
</script>

<Board columns={COLUMNS} {cards} {groupBy} {collapsed} {filter}
  onMove={(m) => { const n = cards.map((c) => ({ ...c })); applyMove(n, { ...m, groupBy }); set(n); }} onRestore={set}
  onGroupBy={(g) => (groupBy = g)} onToggleLane={(v) => (collapsed = collapsed.includes(v) ? collapsed.filter((x) => x !== v) : [...collapsed, v])}
  onCollapse={(l) => (collapsed = l)} onFilter={(s) => (filter = s)} />
