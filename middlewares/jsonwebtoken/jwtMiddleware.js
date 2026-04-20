const jwt = require("jsonwebtoken");
const Response = require("../../classes/Response");
const { secret } = require("../../config/jwtTokenKey");

const jwtMiddleware = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json(Response.sendResponse(false, null, "Missing auth token", 401));
  }

  try {
    req.user = jwt.verify(token, secret);
    next();
  } catch (err) {
    return res.status(401).json(Response.sendResponse(false, null, "Invalid or expired token", 401));
  }
};

module.exports = jwtMiddleware;
