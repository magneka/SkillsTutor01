import { Component, computed } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { Tabs, type TabItem } from '../../components/tabs/tabs';
import { PageShell, Demo } from '../page-shell';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-tabs-page', imports: [Tabs, PageShell, Demo], templateUrl: './tabs-page.html' })
export class TabsPage {
  protected readonly t = pageText('tabs', { nb, nn, en });
  /** computed: the labels follow the language. */
  protected readonly items = computed<TabItem[]>(() => [
    { id: 'overview', label: this.t('overview'), content: this.t('overviewText') },
    { id: 'details', label: this.t('details'), content: this.t('detailsText') },
    { id: 'history', label: this.t('history'), content: this.t('historyText') },
    { id: 'disabled', label: this.t('disabled'), disabled: true },
  ]);
}
