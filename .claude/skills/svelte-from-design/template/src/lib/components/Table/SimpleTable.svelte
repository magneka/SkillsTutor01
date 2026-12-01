<script lang="ts">
  import type { Cell } from './pageList';
  import './Table.css';

  interface Props {
    /** Any of: table-striped table-hover table-bordered table-sm table-head-primary table-head-dark */
    variant?: string;
    caption: string;
    head: string[];
    rows: Cell[][];
  }
  let { variant = '', caption, head, rows }: Props = $props();
</script>

<div class="table-wrap">
  <table class="table {variant}">
    <caption class="sr-only">{caption}</caption>
    <thead><tr>{#each head as h, i (i)}<th scope="col">{h}</th>{/each}</tr></thead>
    <tbody>
      {#each rows as r, i (i)}
        <tr>
          {#each r as c, j (j)}
            <td data-label={head[j]}>
              {#if typeof c === 'object'}{#if c.badge}<span class="badge {c.badge}">{c.text}</span>{:else if c.code}<code>{c.text}</code>{:else}{c.text}{/if}{:else}{c}{/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
