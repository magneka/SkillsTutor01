# Table: uc_product

Stores the items that can be sold.

## Columns

| Column         | Type          | Nullable | Default           | Constraints        | Description                                |
|----------------|---------------|----------|-------------------|--------------------|--------------------------------------------|
| id             | integer       | no       | auto-increment    | primary key        | Unique product identifier                  |
| sku            | varchar(50)   | no       |                   | unique             | Stock keeping unit, business key           |
| name           | varchar(200)  | no       |                   |                    | Product name                               |
| description    | text          | yes      |                   |                    | Longer product description                 |
| category       | varchar(100)  | yes      |                   |                    | Product category                           |
| unit_price     | decimal(10,2) | no       |                   | check >= 0         | Current price per unit, excluding VAT      |
| currency       | char(3)       | no       | 'NOK'             |                    | ISO 4217 currency code                     |
| stock_quantity | integer       | no       | 0                 | check >= 0         | Units currently in stock                   |
| is_active      | boolean       | no       | true              |                    | Inactive products cannot be ordered        |
| created_at     | timestamp     | no       | current_timestamp |                    | When the record was created                |
| updated_at     | timestamp     | no       | current_timestamp |                    | When the record was last changed           |

## Primary key

- `id`

## Foreign keys

None.

## Indexes

| Name                 | Columns   | Unique |
|----------------------|-----------|--------|
| ux_product_sku       | sku       | yes    |
| ix_product_category  | category  | no     |
| ix_product_name      | name      | no     |

## Business rules

- `sku`, `name` and `unit_price` are required on create.
- `unit_price` and `stock_quantity` can never be negative.
- `stock_quantity` is reduced when an order is confirmed and restored when it is cancelled.
- A product referenced by an order item cannot be deleted; set `is_active = false` instead.
- `updated_at` is set on every update.

## Sample data

| id | sku       | name              | category    | unit_price | currency | stock_quantity | is_active |
|----|-----------|-------------------|-------------|------------|----------|----------------|-----------|
| 1  | KB-1001   | Mechanical Keyboard | Peripherals | 899.00   | NOK      | 25             | true      |
| 2  | MS-2001   | Wireless Mouse    | Peripherals | 349.00     | NOK      | 60             | true      |
| 3  | MN-3001   | 27" Monitor       | Displays    | 2990.00    | NOK      | 10             | true      |
