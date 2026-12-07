export interface Customer {
  id: number;
  name: string;
  email: string;
}

export interface Product {
  id: number;
  name: string;
  price: string;
  stock: number;
}

export interface Order {
  id: number;
  customer_id: number;
  product_id: number;
  quantity: number;
  status: string;
  created_at: string;
}

export type NewOrder = Pick<Order, 'customer_id' | 'product_id' | 'quantity'>;
