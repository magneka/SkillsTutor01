import { Component, Input, OnChanges, inject } from '@angular/core';
import { DatePipe } from '@angular/common';

import { Order } from '../models';
import { OrderService } from '../services/order.service';

@Component({
  selector: 'app-order-table',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './order-table.component.html',
})
export class OrderTableComponent implements OnChanges {
  @Input({ required: true }) customerId!: number;

  private readonly orderService = inject(OrderService);
  orders: Order[] = [];

  ngOnChanges(): void {
    this.orderService.listForCustomer(this.customerId).subscribe((orders) => (this.orders = orders));
  }
}
