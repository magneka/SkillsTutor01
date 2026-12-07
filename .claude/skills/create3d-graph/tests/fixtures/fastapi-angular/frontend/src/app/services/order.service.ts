import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { environment } from '../../environments/environment';
import { NewOrder, Order } from '../models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  list() {
    return this.http.get<Order[]>(`${this.baseUrl}/orders`);
  }

  listForCustomer(customerId: number) {
    return this.http.get<Order[]>(`${this.baseUrl}/customers/${customerId}/orders`);
  }

  create(order: NewOrder) {
    return this.http.post<Order>(`${this.baseUrl}/orders`, order);
  }
}
