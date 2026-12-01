import type { CSSProperties, MouseEvent, KeyboardEvent } from 'react';
import './Media.css';

export interface MediaCardProps {
  src: string;
  alt: string;
  title: string;
  caption?: string;
  /** CSS aspect ratio, e.g. "16/9", "4/5", "1" */
  ratio?: string;
  variant?: 'default' | 'framed' | 'overlay' | 'rounded';
  onOpen?: () => void;
  /** Right click, ContextMenu key or Shift+F10: x/y in viewport pixels. */
  onMenu?: (x: number, y: number) => void;
  openLabel?: string;
}

/** Image with caption, hover zoom, click-to-open (lightbox) and a context menu. */
export function MediaCard({ src, alt, title, caption, ratio, variant = 'default', onOpen, onMenu, openLabel = 'Open image' }: MediaCardProps) {
  const style = ratio ? ({ '--ar': ratio } as CSSProperties) : undefined;
  const onContext = (e: MouseEvent) => { if (!onMenu) return; e.preventDefault(); onMenu(e.clientX, e.clientY); };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (onMenu && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); onMenu(r.left + 20, r.top + 20); }
  };
  return (
    <figure className={['media-card', variant !== 'default' && `media-${variant}`].filter(Boolean).join(' ')} style={style}>
      <button type="button" className="media-frame" aria-label={`${openLabel}: ${title}`} onClick={onOpen} onContextMenu={onContext} onKeyDown={onKey}>
        <img src={src} alt={alt} />
      </button>
      <figcaption><b>{title}</b>{caption}</figcaption>
    </figure>
  );
}
