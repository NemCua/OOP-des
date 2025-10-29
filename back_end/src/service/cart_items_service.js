import Database from "../db/database_config.js";

export default class CartItemService {
  constructor() {
    this.db = new Database();
  }
  async getAll() {
    const result = await this.db.query("SELECT * FROM cart_items");
    return result.rows;
  }
  async getOne(id) {
    const result = await this.db.query("SELECT * FROM cart_items WHERE id = $1", [id]);
    return result.rows[0] || null;
  }
  async getByCartId(cartId) {
    const query = `
      SELECT
        ci.id,
        ci.quantity,
        json_build_object(
          'id', p.id,
          'name', p.name,
          'price', p.price,
          'stock', p.stock,
          'image_url', p.image_url
        ) AS product
      FROM cart_items ci
      LEFT JOIN products p ON ci.product_id = p.id
      WHERE ci.cart_id = $1;
    `;
    const res = await this.db.query(query, [cartId]);
    return res.rows;
  }
  // 🟩 1. Thêm sản phẩm vào giỏ — hoặc tăng số lượng nếu đã có
  async addOrUpdateItem(cartId, productId, quantityToAdd = 1) {
    console.log(`[CartItemService] addOrUpdateItem() input:`, { cartId, productId, quantityToAdd });

    const result = await this.db.query(
      `INSERT INTO cart_items (cart_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, product_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity
       RETURNING *;`,
      [cartId, productId, quantityToAdd]
    );

    console.log(`[CartItemService] addOrUpdateItem() output:`, result.rows[0]);
    return result.rows[0];
  }

  // 🟨 2. Tăng số lượng sản phẩm (+1)
  async increaseQuantity(id) {
    console.log(`[CartItemService] increaseQuantity() input:`, { id });

    const result = await this.db.query(
      "UPDATE cart_items SET quantity = quantity + 1, updated_at = NOW() WHERE id = $1 RETURNING *;",
      [id]
    );

    console.log(`[CartItemService] increaseQuantity() output:`, result.rows[0]);
    return result.rows[0];
  }

  // 🟧 3. Giảm số lượng sản phẩm (-1, nếu =0 thì xóa)
  async decreaseQuantity(id) {
    console.log(`[CartItemService] decreaseQuantity() input:`, { id });

    const item = await this.db.query("SELECT * FROM cart_items WHERE id = $1", [id]);
    if (item.rows.length === 0) {
      console.log(`[CartItemService] decreaseQuantity() -> item not found`);
      return null;
    }

    const quantity = item.rows[0].quantity;
    if (quantity <= 1) {
      await this.deleteById(id);
      console.log(`[CartItemService] decreaseQuantity() -> deleted item because quantity <= 1`);
      return { deleted: true };
    }

    const result = await this.db.query(
      "UPDATE cart_items SET quantity = quantity - 1, updated_at = NOW() WHERE id = $1 RETURNING *;",
      [id]
    );

    console.log(`[CartItemService] decreaseQuantity() output:`, result.rows[0]);
    return result.rows[0];
  }

  // 🟦 4. Cập nhật số lượng cụ thể (nhập trực tiếp từ input)
  async updateQuantity(id, newQuantity) {
    console.log(`[CartItemService] updateQuantity() input:`, { id, newQuantity });

    if (newQuantity <= 0) {
      console.log(`[CartItemService] updateQuantity() -> delete item because quantity <= 0`);
      return await this.deleteById(id);
    }

    const result = await this.db.query(
      "UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2 RETURNING *;",
      [newQuantity, id]
    );

    console.log(`[CartItemService] updateQuantity() output:`, result.rows[0]);
    return result.rows[0];
  }

  // 🟥 5. Xóa một sản phẩm trong giỏ
  async deleteById(id) {
    console.log(`[CartItemService] deleteById() input:`, { id });
    const result = await this.db.query("DELETE FROM cart_items WHERE id = $1 RETURNING *;", [id]);
    console.log(`[CartItemService] deleteById() output:`, result.rows[0]);
    return result.rows[0];
  }

  // 🟫 6. Xóa toàn bộ sản phẩm trong giỏ
  async deleteByCartId(cartId) {
    console.log(`[CartItemService] deleteByCartId() input:`, { cartId });
    const result = await this.db.query("DELETE FROM cart_items WHERE cart_id = $1 RETURNING *;", [cartId]);
    console.log(`[CartItemService] deleteByCartId() output:`, result.rows);
    return result.rows;
  }

  // ⬛ 7. Lấy toàn bộ cart item của một giỏ
  async getByCartId(cartId) {
    const result = await this.db.query("SELECT * FROM cart_items WHERE cart_id = $1;", [cartId]);
    return result.rows;
  }
}

// | Action              | Input                                         | Output                                            |
// | ------------------- | --------------------------------------------- | ------------------------------------------------- |
// | Add new             | `{cartId: 1, productId: 2, quantityToAdd: 1}` | `{id: 5, cart_id: 1, product_id: 2, quantity: 1}` |
// | Add same item again | `{cartId: 1, productId: 2, quantityToAdd: 1}` | `{id: 5, cart_id: 1, product_id: 2, quantity: 2}` |
// | Increase (+)        | `{id: 5}`                                     | `{id: 5, quantity: 3}`                            |
// | Decrease (-)        | `{id: 5}`                                     | `{id: 5, quantity: 2}`                            |
// | Update (input=0)    | `{id: 5, newQuantity: 0}`                     | `{deleted: true}`                                 |
// | Delete              | `{id: 5}`                                     | `{id: 5, ...}`                                    |
// | Clear cart          | `{cartId: 1}`                                 | `[list of deleted items]`                         |
