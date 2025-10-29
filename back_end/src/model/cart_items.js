export default class CartItem {
  constructor(id = null, cartId = null, productId = null, quantity = 1) {
    this.id = id;
    this.cartId = cartId;
    this.productId = productId;
    this.quantity = quantity;
  }
}