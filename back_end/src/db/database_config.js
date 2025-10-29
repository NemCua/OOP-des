import pkg from "pg";
const { Pool } = pkg;

class Database {
  constructor() {
    this.pool = new Pool({
      user: "nguyenquochuy",
      host: "localhost",
      database: "GameShop",
      password: "",
      port: 5432,
    });
  }

  async query(text, params) {
    const client = await this.pool.connect();
    try {
      const result = await client.query(text, params);
      return result;
    } finally {
      client.release();
    }
  }
}

export default Database;