# Table: uc_order_item

Stores the order lines: which products, and how many, are on a [uc_order](uc_order.md).

## Columns

| Column      | Type          | Nullable | Default           | Constraints              | Description                                     |
|-------------|---------------|----------|-------------------|--------------------------|-------------------------------------------------|
| id          | integer       | no       | auto-increment    | primary key              | Unique order item identifier                    |
| order_id    | integer       | no       |                   | foreign key → uc_orders.id  | Order this line belongs to                      |
| product_id  | integer       | no       |                   | foreign key → uc_product.id | Product being ordered                           |
| quantity    | integer       | no       |                   | check > 0                | Number of units                                 |
| unit_price  | decimal(10,2) | no       |                   | check >= 0               | Product price at the time of ordering           |
| discount    | decimal(10,2) | no       | 0                 | check >= 0               | Discount amount for the whole line              |
| line_total  | decimal(12,2) | no       |                   | check >= 0               | quantity × unit_price − discount                |
| created_at  | timestamp     | no       | current_timestamp |                          | When the record was created                     |
| updated_at  | timestamp     | no       | current_timestamp |                          | When the record was last changed                |

## Primary key

- `id`

## Foreign keys

| Column     | References | On delete |
|------------|------------|-----------|
| order_id   | uc_orders.id  | cascade   |
| product_id | uc_product.id | restrict  |

## Indexes

| Name                         | Columns              | Unique |
|------------------------------|----------------------|--------|
| ux_order_item_order_product  | order_id, product_id | yes    |
| ix_order_item_product_id     | product_id           | no     |

## Business rules

- A product can appear only once per order; adding it again increases `quantity`.
- `unit_price` is copied from `product.unit_price` when the line is created, so later price changes do not affect existing orders.
- `line_total` is calculated by the business layer.
- `discount` cannot be greater than `quantity × unit_price`.
- Only active products can be added.
- After any change to the lines, the parent order's `subtotal`, `vat_amount` and `total_amount` are recalculated.

## Sample data

| id | order_id | product_id | quantity | unit_price | discount | line_total |
|----|----------|------------|----------|------------|----------|------------|
| 1  | 1        | 1          | 1        | 899.00     | 0.00     | 899.00     |
| 2  | 1        | 2          | 1        | 349.00     | 0.00     | 349.00     |
| 3  | 2        | 3          | 1        | 2990.00    | 0.00     | 2990.00    |
