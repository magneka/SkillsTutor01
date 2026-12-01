<script module lang="ts">
  import type { IconName } from '../Icon/icons';
  export interface MenuItem { id: string; label: string; icon?: IconName }
</script>

<script lang="ts">
  import { tick } from 'svelte';
  import Icon from '../Icon/Icon.svelte';
  import './Media.css';

  interface Props { at: { x: number; y: number } | null; items: MenuItem[]; onSelect: (id: string) => void; onClose: () => void; label?: string }

  /** Positioned menu with arrow-key navigation; closes on Escape or outside click. */
  let { at, items, onSelect, onClose, label = 'Image menu' }: Props = $props();
  let menu = $state<HTMLUListElement>();
  let pos = $state({ left: 0, top: 0 });

  $effect(() => {
    const p = at; if (!p) return;
    void tick().then(() => {
      if (!menu) return;
      const r = menu.getBoundingClientRect();
      pos = { left: Math.min(p.x, window.innerWidth - r.width - 8), top: Math.min(p.y, window.innerHeight - r.height - 8) };
      menu.querySelector('button')?.focus();
    });
    const off = (e: Event) => { if (!menu?.contains(e.target as Node)) onClose(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  });
  const onKey = (e: KeyboardEvent) => {
    const b = [...(menu?.querySelectorAll('button') ?? [])], i = b.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length]?.focus(); }
  };
</script>

{#if at}
  <ul bind:this={menu} class="ctx-menu" role="menu" tabindex="-1" aria-label={label} style:left="{pos.left}px" style:top="{pos.top}px" onkeydown={onKey}>
    {#each items as it (it.id)}
      <li role="none"><button type="button" role="menuitem" onclick={() => { onSelect(it.id); onClose(); }}>{#if it.icon}<Icon name={it.icon} />{/if}{it.label}</button></li>
    {/each}
  </ul>
{/if}
