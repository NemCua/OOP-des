import Database from "../db/database_config.js";
import Account from "../model/account.js";

export default class AccountService {
  constructor() {
    this.db = new Database();
  }

  // 🟩 Lấy tất cả tài khoản (basic)
  async getAll() {
    const result = await this.db.query("SELECT * FROM accounts");
    return result.rows.map(
      (row) =>
        new Account(
          row.id,
          row.user_id,
          row.password,
          row.role,
          row.status,
          row.created_at,
          row.updated_at
        )
    );
  }

  // 🟩 Lấy một tài khoản (basic)
  async getOne(id) {
    const result = await this.db.query("SELECT * FROM accounts WHERE id = $1", [
      id,
    ]);
    return result.rows[0];
  }

  // 🟦 Lấy đầy đủ thông tin 1 account (orders, carts)
  async getFull(id) {
    const query = `
      SELECT 
        accounts.*,
        json_build_object(
          'orders', (
            SELECT json_agg(
              json_build_object(
                'id', orders.id,
                'total_amount', orders.total_amount,
                'status', orders.status,
                'created_at', orders.created_at,
                'details', (
                  SELECT json_agg(
                    json_build_object(
                      'id', order_details.id,
                      'product_id', order_details.product_id,
                      'quantity', order_details.quantity
                    )
                  )
                  FROM order_details WHERE order_details.order_id = orders.id
                )
              )
            )
            FROM orders WHERE orders.account_id = accounts.id
          ),
          'cart', (
            SELECT json_build_object(
              'id', carts.id,
              'created_at', carts.created_at,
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
        ) AS details
      FROM accounts
      WHERE accounts.id = $1;
    `;
    const result = await this.db.query(query, [id]);
    return result.rows[0];
  }

  // 🟥 Lấy đầy đủ thông tin của TẤT CẢ account (admin dashboard)
  async getFullAll() {
    const query = `
      SELECT 
        accounts.*,
        json_build_object(
          'orders', (
            SELECT json_agg(
              json_build_object(
                'id', orders.id,
                'total_amount', orders.total_amount,
                'status', orders.status,
                'created_at', orders.created_at,
                'details', (
                  SELECT json_agg(
                    json_build_object(
                      'id', order_details.id,
                      'product_id', order_details.product_id,
                      'quantity', order_details.quantity
                    )
                  )
                  FROM order_details WHERE order_details.order_id = orders.id
                )
              )
            )
            FROM orders WHERE orders.account_id = accounts.id
          ),
          'cart', (
            SELECT json_build_object(
              'id', carts.id,
              'created_at', carts.created_at,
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
        ) AS details
      FROM accounts;
    `;
    const result = await this.db.query(query);
    return result.rows;
  }
  async softDeleteAccounts() {
  const result = await this.db.query(
    "UPDATE accounts SET status = false RETURNING *"
  );
  return result.rows;
}
  async softDeleteAccountById(id) {
  const result = await this.db.query(
    "UPDATE accounts SET status = false WHERE id = $1 RETURNING *",
    [id]
  );
  return result.rows[0] || null; // null nếu không tìm thấy
}

async hardDeleteAccounts() {
  const result = await this.db.query("DELETE FROM accounts");
  return { deleted: result.rowCount };
}

async hardDeleteAccountById(id) {
  const result = await this.db.query("DELETE FROM accounts WHERE id = $1", [id]);
  return { deleted: result.rowCount };
}

async editAccountById(id, data) {
  if (!data || Object.keys(data).length === 0)
    throw new Error("No data provided for update");

  const keys = Object.keys(data);
  const setClause = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");
  const values = [...Object.values(data), id];

  const result = await this.db.query(
    `UPDATE accounts SET ${setClause} WHERE id = $${values.length} RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

}
