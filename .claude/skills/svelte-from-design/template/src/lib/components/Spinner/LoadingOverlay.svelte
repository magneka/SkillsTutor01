<script lang="ts">
  import { ui } from '../../stores/ui.svelte';
  import Spinner from './Spinner.svelte';
  import './Spinner.css';

  /** Full-page overlay driven by the ui store; makes the page inert while visible. */
  let { pageId = 'page' }: { pageId?: string } = $props();

  $effect(() => {
    const visible = ui.overlay.visible;
    const page = document.getElementById(pageId); if (!page) return;
    page.inert = visible;
    if (visible) page.setAttribute('aria-busy', 'true'); else page.removeAttribute('aria-busy');
  });
</script>

<div class={['overlay', ui.overlay.visible && 'show']} role="alert" aria-live="assertive" aria-hidden={!ui.overlay.visible}>
  {#if ui.overlay.visible}<Spinner size="lg" label={ui.overlay.text} /><span class="overlay-text">{ui.overlay.text}</span>{/if}
</div>
