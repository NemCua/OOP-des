import Database from "../db/database_config.js";
import User from "../model/user.js";

export default class UserService {
  constructor() {
    this.db = new Database();
  }

  // ✅ Lấy tất cả user
  async getAll() {
    const result = await this.db.query("SELECT * FROM users");
    return result.rows.map(
      (row) =>
        new User(
          row.id,
          row.fullname,
          row.email,
          row.address,
          row.created_at,
          row.updated_at
        )
    );
  }

  // ✅ Lấy 1 user
  async getOne(id) {
    const result = await this.db.query("SELECT * FROM users WHERE id = $1", [
      id,
    ]);
    if (!result.rows[0]) return null;
    const row = result.rows[0];
    return new User(
      row.id,
      row.fullname,
      row.email,
      row.address,
      row.created_at,
      row.updated_at
    );
  }

  // ✅ Lấy 1 user + toàn bộ account, order, order_detail, cart, cart_items
  async getFull(id) {
    const query = `
      SELECT 
        users.*,
        json_agg(
          json_build_object(
            'id', accounts.id,
            'role', accounts.role,
            'status', accounts.status,
            'orders', (
              SELECT json_agg(
                json_build_object(
                  'id', orders.id,
                  'total_amount', orders.total_amount,
                  'status', orders.status,
                  'details', (
                    SELECT json_agg(
                      json_build_object(
                        'id', order_details.id,
                        'product_id', order_details.product_id,
                        'quantity', order_details.quantity
                      )
                    )
                    FROM order_details
                    WHERE order_details.order_id = orders.id
                  )
                )
              )
              FROM orders WHERE orders.account_id = accounts.id
            ),
            'cart', (
              SELECT json_build_object(
                'id', carts.id,
                'items', (
                  SELECT json_agg(
                    json_build_object(
                      'id', cart_items.id,
                      'product_id', cart_items.product_id,
                      'quantity', cart_items.quantity
                    )
                  )
                  FROM cart_items WHERE cart_items.cart_id = carts.id
                )
              )
              FROM carts WHERE carts.account_id = accounts.id
            )
          )
        ) AS accounts
      FROM users
      LEFT JOIN accounts ON users.id = accounts.user_id
      WHERE users.id = $1
      GROUP BY users.id;
    `;
    const result = await this.db.query(query, [id]);
    return result.rows[0];
  }
  async getFullAll() {
    const query = `
    SELECT 
      users.*,
      json_agg(
        json_build_object(
          'id', accounts.id,
          'role', accounts.role,
          'orders', (
            SELECT json_agg(
              json_build_object(
                'id', orders.id,
                'total_amount', orders.total_amount,
                'status', orders.status
              )
            )
            FROM orders WHERE orders.account_id = accounts.id
          ),
          'cart', (
            SELECT json_build_object(
              'id', carts.id,
              'items', (
                SELECT json_agg(
                  json_build_object(
                    'id', cart_items.id,
                    'product_id', cart_items.product_id,
                    'quantity', cart_items.quantity
                  )
                )
                FROM cart_items WHERE cart_items.cart_id = carts.id
              )
            )
            FROM carts WHERE carts.account_id = accounts.id
          )
        )
      ) AS accounts
    FROM users
    LEFT JOIN accounts ON users.id = accounts.user_id
    GROUP BY users.id;
  `;
    const result = await this.db.query(query);
    return result.rows;
  }

  async softDeleteUsers() {
    const result = await this.db.query(
      "UPDATE users SET status = false RETURNING *"
    );
    return result.rows;
  }

  async softDeleteUserById(id) {
    const result = await this.db.query(
      "UPDATE users SET status = false WHERE id = $1 RETURNING *",
      [id]
    );
    return result.rows[0] || null;
  }

  async hardDeleteUsers() {
    const result = await this.db.query("DELETE FROM users");
    return { deleted: result.rowCount };
  }

  async hardDeleteUserById(id) {
    const result = await this.db.query("DELETE FROM users WHERE id = $1", [id]);
    return { deleted: result.rowCount };
  }

  async editUserById(id, data) {
    if (!data || Object.keys(data).length === 0)
      throw new Error("No data provided for update");

    const keys = Object.keys(data);
    const setClause = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");
    const values = [...Object.values(data), id];

    const result = await this.db.query(
      `UPDATE users SET ${setClause} WHERE id = $${values.length} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }
}
