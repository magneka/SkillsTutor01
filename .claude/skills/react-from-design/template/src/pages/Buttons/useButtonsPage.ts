import { useState } from 'react';
import { usePageText } from '../../i18n/usePageText';
import type { Variant } from '../../components/Buttons/Button';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useButtonsPage() {
  const { t } = usePageText('buttons', { nb, nn, en });
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('week');
  const variants: Variant[] = ['primary', 'secondary', 'accent', 'success', 'warning', 'danger', 'info'];
  const fakeSave = () => { setLoading(true); setTimeout(() => setLoading(false), 1800); };
  return { t, variants, loading, fakeSave, view, setView };
}
