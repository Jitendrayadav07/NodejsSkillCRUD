const Response = require("../classes/Response");
const skillService = require("../services/skillService");
const C = require("../constants/skillControllerConstants");

const createSkill = async (req, res) => {
  try {
    const { name, description, level } = req.body;
    const result = await skillService.createSkill({ name, description, level });
    return res.status(201).json(Response.sendResponse(true, result, C.SKILL_CREATED, 201));
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json(Response.sendResponse(false, null, error.message, status));
  }
};

const listSkills = async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 50;
    const offset = Number(req.query.offset) || 0;
    const result = await skillService.listSkills({ limit, offset });
    return res.status(200).json(Response.sendResponse(true, result, C.SKILLS_FETCHED, 200));
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json(Response.sendResponse(false, null, error.message, status));
  }
};

const getSkill = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await skillService.getSkillById(id);
    return res.status(200).json(Response.sendResponse(true, result, C.SKILL_FETCHED, 200));
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json(Response.sendResponse(false, null, error.message, status));
  }
};

const updateSkill = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await skillService.updateSkill(id, req.body);
    return res.status(200).json(Response.sendResponse(true, result, C.SKILL_UPDATED, 200));
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json(Response.sendResponse(false, null, error.message, status));
  }
};

const deleteSkill = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await skillService.deleteSkill(id);
    return res.status(200).json(Response.sendResponse(true, result, C.SKILL_DELETED, 200));
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json(Response.sendResponse(false, null, error.message, status));
  }
};

module.exports = { createSkill, listSkills, getSkill, updateSkill, deleteSkill };
