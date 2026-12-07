import { Component, inject } from '@angular/core';
import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { BehaviorSubject, switchMap } from 'rxjs';

import { ProductService } from '../services/product.service';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [AsyncPipe, CurrencyPipe],
  templateUrl: './product-list.component.html',
})
export class ProductListComponent {
  private readonly productService = inject(ProductService);
  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  readonly products$ = this.refresh$.pipe(switchMap(() => this.productService.getProducts()));

  remove(id: number): void {
    this.productService.deleteProduct(id).subscribe(() => this.refresh$.next());
  }
}
