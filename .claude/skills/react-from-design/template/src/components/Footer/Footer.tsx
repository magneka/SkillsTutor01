import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { config } from '../../theme/config';
import { Logo } from '../Header/TopMenu';
import './Footer.css';

/** Footer with the site's own menu labels as link columns. */
export function Footer() {
  const { t } = useTranslation();
  const groups = config.nav.filter((n) => n.children?.length).slice(0, 3);
  const cols = groups.length ? groups : [{ label: config.brand.name, children: config.nav.map((n) => n.label) }];
  const host = config.brand.source ? new URL(config.brand.source).hostname : null;
  return (
    <footer className="site-footer">
      <div className="container-xl">
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            <Link className={['brand', config.brand.footerLogoOnDark && 'logo-on-dark'].filter(Boolean).join(' ')} to="/"><Logo footer /></Link>
            <p className="mt-3">{config.brand.tagline}</p>
          </div>
          {cols.map((g) => (
            <div key={g.label} className={`col-6 col-md-4 col-lg-${groups.length === 3 ? 2 : 4}`}>
              <h3>{g.label}</h3>
              <ul>{(g.children ?? []).slice(0, 6).map((c) => <li key={c}><Link to="/">{c}</Link></li>)}</ul>
            </div>
          ))}
          <div className="col-12 col-md-4 col-lg-2"><h3>{t('app.contact')}</h3><ul><li><a href="mailto:hello@example.com">hello@example.com</a></li></ul></div>
        </div>
        <div className="footer-bottom">
          <span>{t('app.copyright', { year: new Date().getFullYear(), name: config.brand.name })}</span>
          <span>{host ? t('app.derived', { host }) : t('app.original')}</span>
        </div>
      </div>
    </footer>
  );
}
