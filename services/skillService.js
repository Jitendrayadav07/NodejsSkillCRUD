const Skill = require("../models/Skill");
const C = require("../constants/skillControllerConstants");

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function createSkill({ name, description, level }) {
  const existing = await Skill.findByName(name);
  if (existing) throw httpError(C.SKILL_ALREADY_EXISTS, 409);
  return Skill.create({ name, description, level });
}

async function listSkills({ limit, offset } = {}) {
  return Skill.findAll({ limit, offset });
}

async function getSkillById(id) {
  const skill = await Skill.findById(id);
  if (!skill) throw httpError(C.SKILL_NOT_FOUND, 404);
  return skill;
}

async function updateSkill(id, payload) {
  const skill = await Skill.findById(id);
  if (!skill) throw httpError(C.SKILL_NOT_FOUND, 404);

  if (payload.name && payload.name !== skill.name) {
    const clash = await Skill.findByName(payload.name);
    if (clash) throw httpError(C.SKILL_ALREADY_EXISTS, 409);
  }

  return Skill.update(id, payload);
}

async function deleteSkill(id) {
  const removed = await Skill.remove(id);
  if (!removed) throw httpError(C.SKILL_NOT_FOUND, 404);
  return { id };
}

module.exports = {
  createSkill,
  listSkills,
  getSkillById,
  updateSkill,
  deleteSkill,
};
