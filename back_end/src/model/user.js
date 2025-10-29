export default class User {
  constructor(id, fullname = 'User', email, address, created_at = new Date(), updated_at = new Date()) {
    this.id = id;
    this.fullname = fullname;
    this.email = email;
    this.address = address;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }
}