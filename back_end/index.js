import express from "express"
const app = express()
const port = 5100
import UserController from "./src/controller/user_controller.js";
import AccountController from "./src/controller/account_controller.js";

const userController = new UserController();
const accountController = new AccountController()
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello World!')
})
app.get("/delete/users", userController.hardDeleteUsers);
app.get("/delete/accounts", accountController.hardDeleteAccounts);
app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})