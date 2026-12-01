import { useState } from 'react';
import { toast } from 'react-toastify';
import { usePageText } from '../../i18n/usePageText';
import { useAppDispatch } from '../../reduxstore/hooks';
import { hideOverlay, showOverlay } from '../../reduxstore/ui/uiSlice';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useSpinnerPage() {
  const { t } = usePageText('spinner', { nb, nn, en });
  const dispatch = useAppDispatch();
  const [busy, setBusy] = useState(false);
  const overlay = () => { dispatch(showOverlay(t('overlayText'))); setTimeout(() => { dispatch(hideOverlay()); toast.success(t('done')); }, 2500); };
  const buttonLoad = () => { setBusy(true); setTimeout(() => setBusy(false), 1800); };
  return { t, overlay, busy, buttonLoad };
}
