<script module lang="ts">
  export type MediaVariant = 'default' | 'framed' | 'overlay' | 'rounded';
</script>

<script lang="ts">
  import './Media.css';

  interface Props {
    src: string;
    alt: string;
    title: string;
    caption?: string;
    /** CSS aspect ratio, e.g. "16/9", "4/5", "1" */
    ratio?: string;
    variant?: MediaVariant;
    onOpen?: () => void;
    /** Right click, ContextMenu key or Shift+F10: x/y in viewport pixels. */
    onMenu?: (x: number, y: number) => void;
    openLabel?: string;
  }

  /** Image with caption, hover zoom, click-to-open (lightbox) and a context menu. */
  let { src, alt, title, caption, ratio, variant = 'default', onOpen, onMenu, openLabel = 'Open image' }: Props = $props();

  const onContext = (e: MouseEvent) => { if (!onMenu) return; e.preventDefault(); onMenu(e.clientX, e.clientY); };
  const onKey = (e: KeyboardEvent & { currentTarget: HTMLButtonElement }) => {
    if (onMenu && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); onMenu(r.left + 20, r.top + 20); }
  };
</script>

<figure class={['media-card', variant !== 'default' && `media-${variant}`]} style:--ar={ratio}>
  <button type="button" class="media-frame" aria-label="{openLabel}: {title}" onclick={onOpen} oncontextmenu={onContext} onkeydown={onKey}>
    <img {src} {alt} />
  </button>
  <figcaption><b>{title}</b>{caption ?? ''}</figcaption>
</figure>
