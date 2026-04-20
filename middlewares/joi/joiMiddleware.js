const Response = require("../../classes/Response");

const JoiMiddleWare = (schema, source = "body") => (req, res, next) => {
  const data = source === "params" ? req.params : source === "query" ? req.query : req.body;
  const { error, value } = schema.validate(data, { abortEarly: false, stripUnknown: true });

  if (error) {
    const message = error.details.map((d) => d.message).join(", ");
    return res.status(400).json(Response.sendResponse(false, null, message, 400));
  }

  if (source === "params") req.params = value;
  else if (source === "query") req.query = value;
  else req.body = value;

  next();
};

module.exports = JoiMiddleWare;
