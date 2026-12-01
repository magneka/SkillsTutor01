<script module lang="ts">
  export type Variant = 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Icon from '../Icon/Icon.svelte';
  import type { IconName } from '../Icon/icons';
  import './Buttons.css';

  interface Props extends HTMLButtonAttributes {
    variant?: Variant;
    appearance?: 'solid' | 'outline' | 'ghost' | 'link';
    size?: 'sm' | 'md' | 'lg';
    icon?: IconName;
    iconRight?: IconName;
    /** Icon-only button: give it an aria-label. */
    iconOnly?: boolean;
    loading?: boolean;
    block?: boolean;
    /** Hover message (tooltip). */
    tooltip?: string;
    children?: Snippet;
  }

  let { variant = 'primary', appearance = 'solid', size = 'md', icon, iconRight, iconOnly, loading, block, tooltip, class: className, children, type = 'button', ...rest }: Props = $props();
  const cls = $derived(['btn', variant !== 'primary' && `btn-${variant}`, appearance !== 'solid' && `btn-${appearance}`, size !== 'md' && `btn-${size}`,
    iconOnly && 'btn-icon', block && 'btn-block', loading && 'is-loading', className]);
</script>

<button {type} class={cls} data-tip={tooltip} aria-busy={loading || undefined} {...rest}>
  {#if icon}<Icon name={icon} />{/if}{@render children?.()}{#if iconRight}<Icon name={iconRight} />{/if}
</button>
