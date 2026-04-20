const express = require("express");
const skillRoutes = require("./skillRoutes");

const router = express.Router();

router.get("/health", (_req, res) => {
  res.json({ isSuccess: true, result: { status: "ok" }, message: "Service healthy", statusCode: 200 });
});

router.use("/skill", skillRoutes);

module.exports = router;
