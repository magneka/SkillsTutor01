import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { environment } from '../../environments/environment';
import { Product } from '../models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly productsUrl = `${environment.apiUrl}/products`;

  getProducts() {
    return this.http.get<Product[]>(this.productsUrl);
  }

  deleteProduct(id: number) {
    return this.http.delete<void>(`${this.productsUrl}/${id}`);
  }
}
