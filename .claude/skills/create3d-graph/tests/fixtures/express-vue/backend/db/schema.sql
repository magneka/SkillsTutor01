-- PostgreSQL schema for the shop API

CREATE TABLE customers (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(200) NOT NULL,
    email       VARCHAR(320) NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products (
    id     SERIAL PRIMARY KEY,
    sku    VARCHAR(64) NOT NULL UNIQUE,
    name   VARCHAR(200) NOT NULL,
    price  NUMERIC(10, 2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE orders (
    id           SERIAL PRIMARY KEY,
    customer_id  INTEGER NOT NULL REFERENCES customers (id),
    status       VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
    id          SERIAL PRIMARY KEY,
    order_id    INTEGER NOT NULL,
    product_id  INTEGER NOT NULL,
    quantity    INTEGER NOT NULL CHECK (quantity > 0),
    unit_price  NUMERIC(10, 2) NOT NULL,
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (id)
);

CREATE INDEX idx_orders_customer_id ON orders (customer_id);

CREATE VIEW customer_order_totals AS
SELECT c.id                                        AS customer_id,
       c.name                                      AS customer_name,
       COUNT(DISTINCT o.id)                        AS order_count,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS lifetime_value
  FROM customers c
  LEFT JOIN orders o       ON o.customer_id = c.id
  LEFT JOIN order_items oi ON oi.order_id = o.id
 GROUP BY c.id, c.name;

CREATE OR REPLACE FUNCTION order_total(p_order_id INTEGER)
RETURNS NUMERIC
LANGUAGE plpgsql
AS $$
DECLARE
    v_total NUMERIC := 0;
BEGIN
    SELECT COALESCE(SUM(quantity * unit_price), 0)
      INTO v_total
      FROM order_items
     WHERE order_id = p_order_id;

    RETURN v_total;
END;
$$;
