import { ref } from 'vue';
import { usePageText } from '../../i18n/usePageText';
import type { Variant } from '../../components/Buttons/types';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

export function useButtonsPage() {
  const { t } = usePageText('buttons', { nb, nn, en });
  const loading = ref(false);
  const view = ref<'day' | 'week' | 'month'>('week');
  const variants: Variant[] = ['primary', 'secondary', 'accent', 'success', 'warning', 'danger', 'info'];
  const fakeSave = () => { loading.value = true; setTimeout(() => { loading.value = false; }, 1800); };
  return { t, variants, loading, fakeSave, view, views: ['day', 'week', 'month'] as const };
}
