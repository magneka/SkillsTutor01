import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { NAV, isGroup, type NavEntry } from '../../navigation';
import { config } from '../../theme/config';
import { Icon } from '../Icon/Icon';
import { LanguageSwitcher } from './LanguageSwitcher';
import './Header.css';

export function Logo({ footer = false }: { footer?: boolean }) {
  const file = footer ? config.brand.logoFooter || config.brand.logo : config.brand.logo;
  return file ? <img src={`${import.meta.env.BASE_URL}${file}`} alt={config.brand.name} /> : <span className="wordmark">{config.brand.name}</span>;
}

/** Sticky header in the site's own menu style. It routes between the design-system pages (React Router). */
export function TopMenu({ entries = NAV }: { entries?: NavEntry[] }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => { setOpen(null); setMobile(false); }, [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!navRef.current?.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('click', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc); };
  }, []);

  const search = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q') as string;
    toast.info(t('app.searchToast', { q: q || '…' }));
  };

  return (
    <header className="site-header" id="top">
      <div className="container-xl header-inner">
        <Link className="brand" to="/" aria-label={`${config.brand.name} – ${t('app.home')}`}><Logo /></Link>
        <button type="button" className="nav-toggle" aria-expanded={mobile} aria-controls="main-nav" aria-label={t('app.openMenu')} onClick={() => setMobile((m) => !m)}>
          <Icon name="menu" />
        </button>
        <nav id="main-nav" ref={navRef} className={['main-nav', mobile && 'open'].filter(Boolean).join(' ')} aria-label={t('app.designSystem')}>
          <ul className="nav-list">
            {entries.map((e) => isGroup(e) ? (
              <li key={e.key} className="nav-item has-sub">
                <button type="button" className="nav-link" aria-haspopup="true" aria-expanded={open === e.key}
                  aria-current={e.children.some((c) => pathname.startsWith(c.path)) ? 'page' : undefined}
                  onClick={() => setOpen((o) => (o === e.key ? null : e.key))}>
                  {t(`menu.${e.key}`)}<Icon name="chevron" />
                </button>
                <ul className="sub-menu">
                  {e.children.map((c) => <li key={c.key}><NavLink to={c.path}>{t(`menu.${c.key}`)}</NavLink></li>)}
                </ul>
              </li>
            ) : (
              <li key={e.key} className="nav-item"><NavLink className="nav-link" to={e.path}>{t(`menu.${e.key}`)}</NavLink></li>
            ))}
          </ul>
          <LanguageSwitcher />
          <form className="nav-search" role="search" onSubmit={search}>
            <input type="search" name="q" placeholder={t('app.search')} aria-label={t('app.search')} />
            <button type="submit" aria-label={t('app.search')}><Icon name="search" /></button>
          </form>
        </nav>
      </div>
    </header>
  );
}
