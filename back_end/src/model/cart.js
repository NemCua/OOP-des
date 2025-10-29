export default class Cart {
  constructor(id = null, userId = null, createdAt = null, updatedAt = null) {
    this.id = id;
    this.userId = userId;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }
}