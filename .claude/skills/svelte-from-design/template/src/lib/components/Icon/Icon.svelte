<script lang="ts">
  import type { IconName } from './icons';
  import './Icon.css';

  let { name, label, class: className = '', style }: { name: IconName; label?: string; class?: string; style?: string } = $props();
</script>

<svg class={['icon', className]} {style} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
  <use href="#i-{name}" />
</svg>
