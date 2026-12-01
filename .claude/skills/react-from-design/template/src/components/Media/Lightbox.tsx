import { useEffect, useRef } from 'react';
import { Icon } from '../Icon/Icon';
import './Media.css';

export interface LightboxImage { src: string; alt: string; title: string }

export interface LightboxProps {
  images: LightboxImage[];
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
  labels?: { previous: string; next: string; close: string; viewer: string };
}

export function Lightbox({ images, index, onIndex, onClose, labels = { previous: 'Previous image', next: 'Next image', close: 'Close', viewer: 'Image viewer' } }: LightboxProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = index !== null;
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); else if (!open && d.open) d.close(); }, [open]);
  const go = (step: number) => index !== null && onIndex((index + step + images.length) % images.length);
  const img = index !== null ? images[index] : null;
  return (
    <dialog ref={ref} className="modal lightbox" aria-label={labels.viewer} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {img && <><img src={img.src} alt={img.alt} /><p>{img.title}</p></>}
      <button type="button" className="lb-btn lb-prev" aria-label={labels.previous} onClick={() => go(-1)}><Icon name="arrow" style={{ transform: 'rotate(180deg)' }} /></button>
      <button type="button" className="lb-btn lb-next" aria-label={labels.next} onClick={() => go(1)}><Icon name="arrow" /></button>
      <button type="button" className="lb-btn lb-close" aria-label={labels.close} onClick={onClose}><Icon name="x" /></button>
    </dialog>
  );
}
