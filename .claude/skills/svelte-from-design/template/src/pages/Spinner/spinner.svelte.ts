import { pageText } from '../../lib/i18n/i18n.svelte';
import { toast, ui } from '../../lib/stores/ui.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createSpinnerPage() {
  const t = pageText('spinner', { nb, nn, en });
  let busy = $state(false);
  return {
    t,
    get busy() { return busy; },
    overlay() { ui.showOverlay(t('overlayText')); setTimeout(() => { ui.hideOverlay(); toast.success(t('done')); }, 2500); },
    buttonLoad() { busy = true; setTimeout(() => (busy = false), 1800); },
  };
}
