import { Component, computed, input, output } from '@angular/core';
import { pageList } from './page-list';
import { commonText } from '../../i18n/i18n';

/** Page buttons with ellipses (1 … 4 5 [6] 7 8 … 1000). */
@Component({ selector: 'ds-pagination', templateUrl: './pagination.html' })
export class Pagination {
  readonly page = input.required<number>();
  readonly pageCount = input.required<number>();
  readonly pageChange = output<number>();
  protected readonly t = commonText();
  protected readonly pages = computed(() => pageList(this.page(), this.pageCount()));
  protected num(p: number | '…'): number { return p as number; }
}
