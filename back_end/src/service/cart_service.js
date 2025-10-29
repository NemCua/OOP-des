import Database from "../db/database_config.js";

export default class CartService {
  constructor() {
    this.db = new Database();
  }

  // basic
  async getAll() {
    const result = await this.db.query("SELECT * FROM carts");
    return result.rows;
  }

  async getOne(id) {
    const result = await this.db.query("SELECT * FROM carts WHERE id = $1", [id]);
    return result.rows[0] || null;
  }

  // get full for a single cart (include cart_items with product info)
  async getFull(id) {
    const query = `
      SELECT
        carts.*,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', ci.id,
                'product_id', ci.product_id,
                'quantity', ci.quantity,
                'product', json_build_object(
                  'id', p.id,
                  'name', p.name,
                  'price', p.price,
                  'image_url', p.image_url,
                  'stock', p.stock
                )
              )
            )
            FROM cart_items ci
            LEFT JOIN products p ON p.id = ci.product_id
            WHERE ci.cart_id = carts.id
          ), '[]'
        ) AS cart_items
      FROM carts
      WHERE carts.id = $1
      GROUP BY carts.id;
    `;
    const res = await this.db.query(query, [id]);
    return res.rows[0] || null;
  }

  // get full for all carts (admin)
  async getFullAll() {
    const query = `
      SELECT
        carts.*,
        COALESCE(
          json_agg(
            json_build_object(
              'id', ci.id,
              'product_id', ci.product_id,
              'quantity', ci.quantity,
              'product', json_build_object(
                'id', p.id,
                'name', p.name,
                'price', p.price,
                'image_url', p.image_url,
                'stock', p.stock
              )
            )
          ) FILTER (WHERE ci.id IS NOT NULL), '[]'
        ) AS cart_items
      FROM carts
      LEFT JOIN cart_items ci ON carts.id = ci.cart_id
      LEFT JOIN products p ON p.id = ci.product_id
      GROUP BY carts.id
      ORDER BY carts.created_at DESC;
    `;
    const res = await this.db.query(query);
    return res.rows;
  }
  async hardDeleteCarts() {
    const result = await this.db.query("DELETE FROM carts");
    return { deleted: result.rowCount };
  }

  async hardDeleteCartById(id) {
    const result = await this.db.query("DELETE FROM carts WHERE id = $1", [id]);
    return { deleted: result.rowCount };
  }

  async editCartById(id, data) {
    if (!data || Object.keys(data).length === 0)
      throw new Error("No data provided for update");

    const keys = Object.keys(data);
    const setClause = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");
    const values = [...Object.values(data), id];

    const result = await this.db.query(
      `UPDATE carts SET ${setClause} WHERE id = $${values.length} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }
  async getOrCreateCartByAccountId(accountId) {
  
  const existing = await this.db.query(
    "SELECT * FROM carts WHERE account_id = $1 AND status = 'active' LIMIT 1;",
    [accountId]
  );

  if (existing.rows.length > 0) {
    return existing.rows[0]; // Đã có giỏ, dùng lại
  }

  // Nếu chưa có thì tạo mới
  const result = await this.db.query(
    "INSERT INTO carts (account_id, status) VALUES ($1, 'active') RETURNING *;",
    [accountId]
  );

  return result.rows[0];
}
  
}
