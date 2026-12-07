import { Component, Input, OnInit, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Observable } from 'rxjs';

import { Customer } from '../models';
import { CustomerService } from '../services/customer.service';
import { OrderTableComponent } from '../orders/order-table.component';

@Component({
  selector: 'app-customer-detail',
  standalone: true,
  imports: [AsyncPipe, OrderTableComponent],
  templateUrl: './customer-detail.component.html',
})
export class CustomerDetailComponent implements OnInit {
  @Input() id!: string;

  private customerService = inject(CustomerService);
  customer$!: Observable<Customer>;

  ngOnInit(): void {
    this.customer$ = this.customerService.getById(Number(this.id));
  }
}
