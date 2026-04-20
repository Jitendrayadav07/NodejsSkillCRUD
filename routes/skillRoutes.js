const express = require("express");
const JoiMiddleWare = require("../middlewares/joi/joiMiddleware");
const skillController = require("../controllers/SkillController");
const {
  createSkillSchema,
  updateSkillSchema,
  skillIdParamSchema,
} = require("../validations/skillValidations");

const router = express.Router();

/**
 * @openapi
 * tags:
 *   name: Skill
 *   description: Skill CRUD endpoints
 */

/**
 * @openapi
 * /skill:
 *   post:
 *     tags: [Skill]
 *     summary: Create a new skill
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, level]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               level: { type: string, enum: [beginner, intermediate, advanced] }
 *     responses:
 *       201: { description: Skill created, content: { application/json: { schema: { $ref: '#/components/schemas/ApiEnvelope' } } } }
 *       409: { description: Skill already exists }
 */
router.post("/", JoiMiddleWare(createSkillSchema, "body"), skillController.createSkill);

/**
 * @openapi
 * /skill:
 *   get:
 *     tags: [Skill]
 *     summary: List skills
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0 }
 *     responses:
 *       200: { description: Skills fetched }
 */
router.get("/", skillController.listSkills);

/**
 * @openapi
 * /skill/{id}:
 *   get:
 *     tags: [Skill]
 *     summary: Get a skill by id
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Skill fetched }
 *       404: { description: Skill not found }
 */
router.get("/:id", JoiMiddleWare(skillIdParamSchema, "params"), skillController.getSkill);

/**
 * @openapi
 * /skill/{id}:
 *   put:
 *     tags: [Skill]
 *     summary: Update a skill
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               level: { type: string, enum: [beginner, intermediate, advanced] }
 *     responses:
 *       200: { description: Skill updated }
 *       404: { description: Skill not found }
 */
router.put(
  "/:id",
  JoiMiddleWare(skillIdParamSchema, "params"),
  JoiMiddleWare(updateSkillSchema, "body"),
  skillController.updateSkill
);

/**
 * @openapi
 * /skill/{id}:
 *   delete:
 *     tags: [Skill]
 *     summary: Delete a skill
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Skill deleted }
 *       404: { description: Skill not found }
 */
router.delete("/:id", JoiMiddleWare(skillIdParamSchema, "params"), skillController.deleteSkill);

module.exports = router;
