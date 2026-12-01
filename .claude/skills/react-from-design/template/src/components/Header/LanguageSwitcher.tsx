import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../reduxstore/hooks';
import { selectLanguage, setLanguage } from '../../reduxstore/language/languageSlice';
import { config, type Language } from '../../theme/config';
import { Icon } from '../Icon/Icon';
import './Header.css';

/** Language choice is stored in Redux; App syncs it to i18next (no reload). */
export function LanguageSwitcher() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const language = useAppSelector(selectLanguage);
  return (
    <label className="lang-switch">
      <Icon name="globe" />
      <span className="sr-only">{t('app.language')}</span>
      <select value={language} onChange={(e) => dispatch(setLanguage(e.target.value as Language))}>
        {config.i18n.languages.map((l) => <option key={l} value={l}>{t(`lang.${l}`)}</option>)}
      </select>
    </label>
  );
}
