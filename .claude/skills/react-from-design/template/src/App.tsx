import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ToastContainer } from 'react-toastify';
import { useAppSelector } from './reduxstore/hooks';
import { selectLanguage } from './reduxstore/language/languageSlice';
import { IconSprite } from './components/Icon/Icon';
import { TopMenu } from './components/Header/TopMenu';
import { Footer } from './components/Footer/Footer';
import { LoadingOverlay } from './components/Spinner/LoadingOverlay';

/** Keeps i18next and <html lang> in sync with the language stored in Redux. */
function useLanguageSync() {
  const language = useAppSelector(selectLanguage);
  const { i18n } = useTranslation();
  useEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language);
    document.documentElement.lang = language;
  }, [language, i18n]);
}

export default function App() {
  useLanguageSync();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <IconSprite />
      <a className="skip-link" href="#main">{t('app.skip')}</a>
      <div id="page">
        <TopMenu />
        <main id="main"><Outlet /></main>
        <Footer />
      </div>
      <ToastContainer position="bottom-right" theme="colored" autoClose={3500} newestOnTop />
      <LoadingOverlay />
    </>
  );
}
