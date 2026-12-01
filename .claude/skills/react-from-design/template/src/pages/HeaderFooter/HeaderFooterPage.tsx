import { useState } from 'react';
import { Icon } from '../../components/Icon/Icon';
import { Logo } from '../../components/Header/TopMenu';
import { PageShell } from '../Section';
import { useHeaderFooterPage } from './useHeaderFooterPage';

/** The site's original menu items, rendered with the same header styles (static example). */
export default function HeaderFooterPage() {
  const { t, siteNav } = useHeaderFooterPage();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <PageShell title={t('title')} intro={t('intro')}>
      <h3>{t('original')}</h3>
      <div className="site-header site-header-demo" role="presentation">
        <div className="header-inner">
          <span className="brand"><Logo /></span>
          <nav className="main-nav" aria-label={t('original')}>
            <ul className="nav-list">
              {siteNav.map((n, i) => n.children?.length ? (
                <li key={n.label} className="nav-item has-sub">
                  <button type="button" className="nav-link" aria-haspopup="true" aria-expanded={open === i} aria-current={i === 0 ? 'page' : undefined} onClick={() => setOpen(open === i ? null : i)}>
                    {n.label}<Icon name="chevron" />
                  </button>
                  <ul className="sub-menu">{n.children.map((c) => <li key={c}><a href="#top" onClick={(e) => e.preventDefault()}>{c}</a></li>)}</ul>
                </li>
              ) : (
                <li key={n.label} className="nav-item"><a className="nav-link" href="#top" aria-current={i === 0 ? 'page' : undefined} onClick={(e) => e.preventDefault()}>{n.label}</a></li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </PageShell>
  );
}
