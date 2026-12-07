# Table: uc_customer

Stores the people or companies that place orders.

## Columns

| Column        | Type          | Nullable | Default           | Constraints        | Description                              |
|---------------|---------------|----------|-------------------|--------------------|------------------------------------------|
| id            | integer       | no       | auto-increment    | primary key        | Unique customer identifier               |
| first_name    | varchar(100)  | no       |                   |                    | Customer first name                      |
| last_name     | varchar(100)  | no       |                   |                    | Customer last name                       |
| email         | varchar(255)  | no       |                   | unique             | Contact email, used for login/lookup     |
| phone         | varchar(30)   | yes      |                   |                    | Contact phone number                     |
| address_line1 | varchar(200)  | yes      |                   |                    | Street address                           |
| address_line2 | varchar(200)  | yes      |                   |                    | Apartment, suite, etc.                   |
| postal_code   | varchar(20)   | yes      |                   |                    | Postal / ZIP code                        |
| city          | varchar(100)  | yes      |                   |                    | City                                     |
| country       | char(2)       | yes      |                   |                    | ISO 3166-1 alpha-2 country code (e.g. NO)|
| is_active     | boolean       | no       | true              |                    | Inactive customers cannot place orders   |
| created_at    | timestamp     | no       | current_timestamp |                    | When the record was created              |
| updated_at    | timestamp     | no       | current_timestamp |                    | When the record was last changed         |

## Primary key

- `id`

## Foreign keys

None.

## Indexes

| Name                    | Columns              | Unique |
|-------------------------|----------------------|--------|
| ux_customer_email       | email                | yes    |
| ix_customer_last_name   | last_name, first_name| no     |

## Business rules

- `email` must be a valid email address and is stored in lower case.
- `first_name`, `last_name` and `email` are required on create.
- A customer with existing orders cannot be deleted; set `is_active = false` instead.
- `updated_at` is set on every update.

## Sample data

| id | first_name | last_name | email                 | phone        | city   | country | is_active |
|----|------------|-----------|-----------------------|--------------|--------|---------|-----------|
| 1  | Kari       | Nordmann  | kari@example.com      | +47 9000000  | Oslo   | NO      | true      |
| 2  | Ola        | Hansen    | ola.hansen@example.com| +47 9000001  | Bergen | NO      | true      |
