<script module lang="ts">
  export type PanelVariant = 'default' | 'primary' | 'secondary' | 'accent' | 'extra' | 'soft' | 'soft-accent' | 'edge' | 'dashed' | 'dark' | 'thick';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from '../Icon/Icon.svelte';
  import type { IconName } from '../Icon/icons';
  import './Panels.css';

  interface Props {
    variant?: PanelVariant;
    /** Use one of the site's own surfaces (.surface-N from the design system). */
    surface?: number;
    title?: string;
    icon?: IconName;
    footer?: string | Snippet;
    class?: string;
    children?: Snippet;
  }
  let { variant = 'default', surface, title, icon, footer, class: className, children }: Props = $props();
</script>

<section class={['panel', variant !== 'default' && `panel-${variant}`, surface && `surface-${surface}`, className]}>
  {#if title}<div class="panel-header">{#if icon}<Icon name={icon} />{/if}{title}</div>{/if}
  <div class="panel-body">{@render children?.()}</div>
  {#if footer}<div class="panel-footer">{#if typeof footer === 'function'}{@render footer()}{:else}{footer}{/if}</div>{/if}
</section>
