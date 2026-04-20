const Joi = require("joi");

const levelValues = ["beginner", "intermediate", "advanced"];

const createSkillSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required().messages({
    "string.empty": "Name is required",
    "any.required": "Name is required",
  }),
  description: Joi.string().trim().max(1000).allow("", null),
  level: Joi.string()
    .valid(...levelValues)
    .required()
    .messages({ "any.only": `Level must be one of ${levelValues.join(", ")}` }),
});

const updateSkillSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100),
  description: Joi.string().trim().max(1000).allow("", null),
  level: Joi.string().valid(...levelValues),
}).min(1);

const skillIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = { createSkillSchema, updateSkillSchema, skillIdParamSchema };
