import Database from "../db/database_config.js";

export default class OrderService {
  constructor() {
    this.db = new Database();
  }

  // basic
  async getAll() {
    const result = await this.db.query("SELECT * FROM orders");
    return result.rows;
  }

  async getOne(id) {
    const result = await this.db.query("SELECT * FROM orders WHERE id = $1", [id]);
    return result.rows[0] || null;
  }

  // get full for a single order (include order_details with product info)
  async getFull(id) {
    const query = `
      SELECT 
        orders.*,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', od.id,
                'product_id', od.product_id,
                'quantity', od.quantity,
                'product', json_build_object(
                  'id', p.id,
                  'name', p.name,
                  'price', p.price,
                  'image_url', p.image_url,
                  'category', p.category
                )
              )
            )
            FROM order_details od
            LEFT JOIN products p ON p.id = od.product_id
            WHERE od.order_id = orders.id
          ), '[]'
        ) AS order_items
      FROM orders
      WHERE orders.id = $1
      GROUP BY orders.id;
    `;
    const res = await this.db.query(query, [id]);
    return res.rows[0] || null;
  }

  // get full for all orders (admin listing)
  async getFullAll() {
    const query = `
      SELECT 
        orders.*,
        COALESCE(
          json_agg(
            json_build_object(
              'id', od.id,
              'product_id', od.product_id,
              'quantity', od.quantity,
              'product', json_build_object(
                'id', p.id,
                'name', p.name,
                'price', p.price,
                'image_url', p.image_url,
                'category', p.category
              )
            )
          ) FILTER (WHERE od.id IS NOT NULL), '[]'
        ) AS order_items
      FROM orders
      LEFT JOIN order_details od ON orders.id = od.order_id
      LEFT JOIN products p ON p.id = od.product_id
      GROUP BY orders.id
      ORDER BY orders.created_at DESC;
    `;
    const res = await this.db.query(query);
    return res.rows;
  }
  async softDeleteOrders() {
    const result = await this.db.query(
      "UPDATE orders SET status = 'cancelled' RETURNING *"
    );
    return result.rows;
  }

  async softDeleteOrderById(id) {
    const result = await this.db.query(
      "UPDATE orders SET status = 'cancelled' WHERE id = $1 RETURNING *",
      [id]
    );
    return result.rows[0] || null;
  }

  async hardDeleteOrders() {
    const result = await this.db.query("DELETE FROM orders");
    return { deleted: result.rowCount };
  }

  async hardDeleteOrderById(id) {
    const result = await this.db.query("DELETE FROM orders WHERE id = $1", [id]);
    return { deleted: result.rowCount };
  }

  async editOrderById(id, data) {
    if (!data || Object.keys(data).length === 0)
      throw new Error("No data provided for update");

    const keys = Object.keys(data);
    const setClause = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");
    const values = [...Object.values(data), id];

    const result = await this.db.query(
      `UPDATE orders SET ${setClause} WHERE id = $${values.length} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }
}
