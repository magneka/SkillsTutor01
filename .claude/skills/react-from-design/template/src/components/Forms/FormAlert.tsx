import { useTranslation } from 'react-i18next';
import { Icon } from '../Icon/Icon';
import './Forms.css';

/** Shown on top of a form while it has (touched) invalid fields. */
export function FormAlert({ count }: { count: number }) {
  const { t } = useTranslation();
  if (!count) return null;
  return (
    <div className="alert alert-danger form-alert show" role="alert">
      <Icon name="alert" />
      <div><span className="alert-title">{t('form.errorsTitle')}</span><p>{t('form.errorsCount', { count })}</p></div>
    </div>
  );
}
