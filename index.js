require("dotenv").config();
const express = require("express");
const cors = require("cors");
const formData = require("express-form-data");

const routes = require("./routes");
const { mountSwagger } = require("./config/swagger");
const { pool } = require("./config/db");
const Response = require("./classes/Response");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(formData.parse());
app.use(express.static("public"));

mountSwagger(app);
app.use("/api", routes);

app.use((_req, res) => {
  res.status(404).json(Response.sendResponse(false, null, "Route not found", 404));
});

app.use((err, _req, res, _next) => {
  const status = err.statusCode || 500;
  console.error("[error]", err.message);
  res.status(status).json(Response.sendResponse(false, null, err.message, status));
});

async function start() {
  try {
    const { rows } = await pool.query("SELECT NOW() as now");
    console.log(`[db] connected @ ${rows[0].now}`);
  } catch (err) {
    console.error("[db] connection failed:", err.message);
  }

  app.listen(PORT, () => {
    console.log(`[server] listening on http://localhost:${PORT}`);
    console.log(`[docs]   http://localhost:${PORT}/api-docs`);
  });
}

start();
