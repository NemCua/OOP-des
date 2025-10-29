import UserService from "../service/user_service.js";
export default class UserController {
  constructor() {
    this.userService = new UserService();
  }
  getFullAll = async (req, res) => {
    try {
      const users = await this.userService.getFullAll();
      res.json(users);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };
  hardDeleteUsers = async (req, res) => {
    try {
      const users = await this.userService.hardDeleteUsers();
      res.json(users);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };

}