<script setup lang="ts">
import Board from '../../components/Board/Board.vue';
import PageShell from '../PageShell.vue';
import Demo from '../Demo.vue';
import { useBoardPage } from './useBoardPage';

const { t, board, language, columns, cards, epicName, restore } = useBoardPage();
</script>

<template>
  <PageShell :title="t('title')" :intro="t('intro')">
    <p>{{ t('keyboard') }}</p>
    <Demo>
      <Board :columns="columns" :cards="cards" :group-by="board.groupBy" :collapsed="board.collapsed" :filter="board.filter" :locale="language.locale" :epic-name="epicName"
        @move="board.moveCard" @restore="restore" @group-by="board.setGroupBy" @toggle-lane="board.toggleLane" @collapse="board.setCollapsed" @filter="board.setFilter" />
    </Demo>
  </PageShell>
</template>
