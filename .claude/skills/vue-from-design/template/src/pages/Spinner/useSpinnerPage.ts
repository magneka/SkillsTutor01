import { ref } from 'vue';
import { usePageText } from '../../i18n/usePageText';
import { toast, useUiStore } from '../../stores/ui/ui';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useSpinnerPage() {
  const { t } = usePageText('spinner', { nb, nn, en });
  const ui = useUiStore();
  const busy = ref(false);
  const overlay = () => { ui.showOverlay(t('overlayText')); setTimeout(() => { ui.hideOverlay(); toast.success(t('done')); }, 2500); };
  const buttonLoad = () => { busy.value = true; setTimeout(() => { busy.value = false; }, 1800); };
  return { t, overlay, busy, buttonLoad };
}
