<script lang="ts">
  import { STEPS } from '../../theme/color';
  import './Colors.css';

  let { name }: { name: string } = $props();
</script>

<div class="scale-strip" role="img" aria-label="{name} 50–900">
  {#each STEPS as s (s)}<span style:background="var(--{name}-{s})" style:color={s < 500 ? `var(--${name}-900)` : '#fff'}>{s}</span>{/each}
</div>
