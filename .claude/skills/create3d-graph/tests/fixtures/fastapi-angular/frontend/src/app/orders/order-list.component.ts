import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { NewOrder, Order, Product } from '../models';
import { OrderService } from '../services/order.service';
import { ProductService } from '../services/product.service';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './order-list.component.html',
})
export class OrderListComponent implements OnInit {
  private orderService = inject(OrderService);
  private productService = inject(ProductService);

  orders: Order[] = [];
  products: Product[] = [];
  draft: NewOrder = { customer_id: 0, product_id: 0, quantity: 1 };

  ngOnInit(): void {
    this.orderService.list().subscribe((orders) => (this.orders = orders));
    this.productService.getProducts().subscribe((products) => (this.products = products));
  }

  submit(): void {
    this.orderService.create(this.draft).subscribe((order) => this.orders.unshift(order));
  }
}
