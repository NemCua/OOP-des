export default class Account {
  constructor(
    id,
    user_id,
    password,
    role = "customer",
    status = true,
    created_at = new Date(),
    updated_at = new Date()
  ) {
    this.id = id;                    // ID của account
    this.user_id = user_id;          // Liên kết đến user
    this.password = password;        // Mật khẩu
    this.role = role;                // Vai trò (customer / admin)
    this.status = status;            // Còn hoạt động hay không (true/false)
    this.created_at = created_at;    // Thời điểm tạo
    this.updated_at = updated_at;    // Thời điểm cập nhật
  }
}