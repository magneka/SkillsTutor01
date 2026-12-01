<script module lang="ts">
  import type { Snippet } from 'svelte';
  export interface TabItem { id: string; label: string; content?: string | Snippet; disabled?: boolean }
</script>

<script lang="ts">
  import './Tabs.css';

  interface Props {
    items: TabItem[];
    label: string;
    variant?: 'underline' | 'bordered' | 'pills' | 'filled';
    /** Colour accent: primary-bordered or accent pills. */
    color?: 'default' | 'primary' | 'accent';
    defaultTab?: string;
    onChange?: (id: string) => void;
  }

  /** WAI-ARIA tabs: arrow keys, Home/End, disabled tabs are skipped. */
  let { items, label, variant = 'underline', color = 'default', defaultTab, onChange }: Props = $props();
  const uid = $props.id();
  // svelte-ignore state_referenced_locally
  let active = $state(defaultTab ?? items.find((i) => !i.disabled)?.id);
  const refs: Record<string, HTMLButtonElement> = {};
  const enabled = $derived(items.filter((i) => !i.disabled));
  const select = (id: string) => { active = id; onChange?.(id); refs[id]?.focus(); };
  const onKey = (e: KeyboardEvent) => {
    const i = enabled.findIndex((x) => x.id === active);
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (step) { e.preventDefault(); select(enabled[(i + step + enabled.length) % enabled.length].id); }
    else if (e.key === 'Home') { e.preventDefault(); select(enabled[0].id); }
    else if (e.key === 'End') { e.preventDefault(); select(enabled[enabled.length - 1].id); }
  };
</script>

<div class={['tabs', variant !== 'underline' && `tabs-${variant}`, color !== 'default' && `tabs-${color}`]}>
  <div class="tab-list" role="tablist" tabindex="-1" aria-label={label} onkeydown={onKey}>
    {#each items as tab (tab.id)}
      <button bind:this={refs[tab.id]} type="button" role="tab" class="tab" id="{uid}-t-{tab.id}" aria-controls="{uid}-p-{tab.id}"
        aria-selected={active === tab.id} aria-disabled={tab.disabled || undefined} tabindex={active === tab.id ? 0 : -1}
        onclick={() => !tab.disabled && select(tab.id)}>{tab.label}</button>
    {/each}
  </div>
  {#each items as tab (tab.id)}
    <div class="tab-panel" role="tabpanel" id="{uid}-p-{tab.id}" aria-labelledby="{uid}-t-{tab.id}" hidden={active !== tab.id}>
      {#if active === tab.id && tab.content}{#if typeof tab.content === 'function'}{@render tab.content()}{:else}<p>{tab.content}</p>{/if}{/if}
    </div>
  {/each}
</div>
