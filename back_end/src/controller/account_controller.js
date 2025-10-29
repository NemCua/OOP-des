import AccountService from "../service/account_service.js";

export default class AccountController {
  constructor() {
    this.accountService = new AccountService();
  }

  // ✅ Lấy toàn bộ accounts
  getFullAll = async (req, res) => {
    try {
      const accounts = await this.accountService.getFullAll();
      res.json(accounts);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };

  hardDeleteAccounts = async (req, res) => {
    try {
      const accounts = await this.accountService.hardDeleteAccounts();
      res.json(accounts);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };
}