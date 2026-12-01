<script module lang="ts">
  export interface LightboxImage { src: string; alt: string; title: string }
</script>

<script lang="ts">
  import Icon from '../Icon/Icon.svelte';
  import './Media.css';

  interface Props {
    images: LightboxImage[];
    index: number | null;
    onIndex: (i: number) => void;
    onClose: () => void;
    labels?: { previous: string; next: string; close: string; viewer: string };
  }
  let { images, index, onIndex, onClose, labels = { previous: 'Previous image', next: 'Next image', close: 'Close', viewer: 'Image viewer' } }: Props = $props();
  let dialog = $state<HTMLDialogElement>();
  const open = $derived(index !== null);
  const img = $derived(index !== null ? images[index] : null);

  $effect(() => { const d = dialog; if (!d) return; if (open && !d.open) d.showModal(); else if (!open && d.open) d.close(); });
  const go = (step: number) => { if (index !== null) onIndex((index + step + images.length) % images.length); };
</script>

<dialog bind:this={dialog} class="modal lightbox" aria-label={labels.viewer} oncancel={(e) => { e.preventDefault(); onClose(); }}
  onkeydown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); }}
  onclick={(e) => { if (e.target === dialog) onClose(); }}>
  {#if img}<img src={img.src} alt={img.alt} /><p>{img.title}</p>{/if}
  <button type="button" class="lb-btn lb-prev" aria-label={labels.previous} onclick={() => go(-1)}><Icon name="arrow" style="transform:rotate(180deg)" /></button>
  <button type="button" class="lb-btn lb-next" aria-label={labels.next} onclick={() => go(1)}><Icon name="arrow" /></button>
  <button type="button" class="lb-btn lb-close" aria-label={labels.close} onclick={onClose}><Icon name="x" /></button>
</dialog>
