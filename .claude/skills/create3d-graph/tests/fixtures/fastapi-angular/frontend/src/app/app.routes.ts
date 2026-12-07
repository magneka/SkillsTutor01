import { Routes } from '@angular/router';

import { CustomerListComponent } from './customers/customer-list.component';
import { CustomerDetailComponent } from './customers/customer-detail.component';
import { ProductListComponent } from './products/product-list.component';

export const routes: Routes = [
  { path: '', redirectTo: 'customers', pathMatch: 'full' },
  { path: 'customers', component: CustomerListComponent },
  { path: 'customers/:id', component: CustomerDetailComponent },
  {
    path: 'orders',
    loadComponent: () => import('./orders/order-list.component').then((m) => m.OrderListComponent),
  },
  { path: 'products', component: ProductListComponent },
  { path: '**', redirectTo: 'customers' },
];
