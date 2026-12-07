const pool = require('../db/pool');

async function findAll() {
  const { rows } = await pool.query(
    'SELECT id, name, email, created_at FROM customers ORDER BY name'
  );
  return rows;
}

async function findById(id) {
  const { rows } = await pool.query(
    'SELECT id, name, email, created_at FROM customers WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

async function insert({ name, email }) {
  const { rows } = await pool.query(
    'INSERT INTO customers (name, email) VALUES ($1, $2) RETURNING *',
    [name, email]
  );
  return rows[0];
}

async function findOrderTotals() {
  const { rows } = await pool.query(
    `SELECT customer_id, customer_name, order_count, lifetime_value
       FROM customer_order_totals
      ORDER BY lifetime_value DESC
      LIMIT 10`
  );
  return rows;
}

module.exports = { findAll, findById, insert, findOrderTotals };
