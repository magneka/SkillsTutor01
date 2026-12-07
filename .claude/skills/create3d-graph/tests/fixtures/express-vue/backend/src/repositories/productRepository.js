const pool = require('../db/pool');

exports.findAll = async () => {
  const result = await pool.query('SELECT id, sku, name, price FROM products ORDER BY name');
  return result.rows;
};

exports.update = async (id, { name, price }) => {
  const result = await pool.query(
    `UPDATE products
        SET name = COALESCE($2, name),
            price = COALESCE($3, price)
      WHERE id = $1
  RETURNING *`,
    [id, name, price]
  );
  return result.rows[0];
};
