import { useEffect } from 'react';
import { useAppSelector } from '../../reduxstore/hooks';
import { Spinner } from './Spinner';
import './Spinner.css';

/** Full-page overlay driven by the ui slice; makes the page inert while visible. */
export function LoadingOverlay({ pageId = 'page' }: { pageId?: string }) {
  const { visible, text } = useAppSelector((s) => s.ui.overlay);
  useEffect(() => {
    const page = document.getElementById(pageId); if (!page) return;
    page.inert = visible;
    if (visible) page.setAttribute('aria-busy', 'true'); else page.removeAttribute('aria-busy');
  }, [visible, pageId]);
  return (
    <div className={['overlay', visible && 'show'].filter(Boolean).join(' ')} role="alert" aria-live="assertive" aria-hidden={!visible}>
      {visible && <><Spinner size="lg" label={text} /><span className="overlay-text">{text}</span></>}
    </div>
  );
}
