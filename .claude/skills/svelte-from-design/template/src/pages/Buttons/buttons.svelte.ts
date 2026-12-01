import { pageText } from '../../lib/i18n/i18n.svelte';
import type { Variant } from '../../lib/components/Buttons/Button.svelte';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function createButtonsPage() {
  const t = pageText('buttons', { nb, nn, en });
  let loading = $state(false);
  let view = $state('week');
  const variants: Variant[] = ['primary', 'secondary', 'accent', 'success', 'warning', 'danger', 'info'];
  return {
    t, variants, views: ['day', 'week', 'month'] as const,
    get loading() { return loading; },
    get view() { return view; },
    setView(v: string) { view = v; },
    fakeSave() { loading = true; setTimeout(() => (loading = false), 1800); },
  };
}
