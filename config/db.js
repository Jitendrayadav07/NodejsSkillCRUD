const { Pool } = require("pg");
require("dotenv").config();

const { DATABASE_URL, NODE_ENV } = process.env;

if (!DATABASE_URL) {
  console.warn("[pg] DATABASE_URL missing in .env");
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: NODE_ENV === "production" ? { rejectUnauthorized: false } : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on("error", (err) => {
  console.error("[pg] unexpected pool error:", err.message);
});

async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  if (NODE_ENV !== "production") {
    console.log("[pg]", { text, rows: res.rowCount, ms: Date.now() - start });
  }
  return res;
}

module.exports = { pool, query };
