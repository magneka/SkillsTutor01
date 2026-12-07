const pool = require('../db/pool');

async function findAllWithCustomer() {
  const { rows } = await pool.query(`
    SELECT o.id, o.status, o.created_at, c.id AS customer_id, c.name AS customer_name
      FROM orders o
      JOIN customers c ON c.id = o.customer_id
     ORDER BY o.created_at DESC
  `);
  return rows;
}

async function findByCustomerId(customerId) {
  const { rows } = await pool.query(
    'SELECT id, status, created_at FROM orders WHERE customer_id = $1 ORDER BY created_at DESC',
    [customerId]
  );
  return rows;
}

async function findById(id) {
  const { rows } = await pool.query('SELECT * FROM orders WHERE id = $1', [id]);
  return rows[0] || null;
}

async function findItems(orderId) {
  const { rows } = await pool.query(
    `SELECT oi.id, oi.quantity, oi.unit_price, p.id AS product_id, p.name AS product_name
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1`,
    [orderId]
  );
  return rows;
}

async function calculateTotal(orderId) {
  const { rows } = await pool.query('SELECT order_total($1) AS total', [orderId]);
  return Number(rows[0].total);
}

async function createWithItems(customerId, items) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      "INSERT INTO orders (customer_id, status) VALUES ($1, 'pending') RETURNING *",
      [customerId]
    );
    const order = rows[0];

    for (const item of items) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         SELECT $1, p.id, $3, p.price FROM products p WHERE p.id = $2`,
        [order.id, item.productId, item.quantity]
      );
    }

    await client.query('COMMIT');
    return order;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function deleteById(id) {
  await pool.query('DELETE FROM orders WHERE id = $1', [id]);
}

module.exports = {
  findAllWithCustomer,
  findByCustomerId,
  findById,
  findItems,
  calculateTotal,
  createWithItems,
  deleteById,
};
