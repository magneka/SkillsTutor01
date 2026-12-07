import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Customer } from '../models';
import { CustomerService } from '../services/customer.service';

@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './customer-list.component.html',
})
export class CustomerListComponent implements OnInit {
  customers: Customer[] = [];
  newCustomer = { name: '', email: '' };

  constructor(private customerService: CustomerService) {}

  ngOnInit(): void {
    this.customerService.getAll().subscribe((customers) => (this.customers = customers));
  }

  addCustomer(): void {
    this.customerService.create(this.newCustomer).subscribe((created) => {
      this.customers = [...this.customers, created];
      this.newCustomer = { name: '', email: '' };
    });
  }
}
