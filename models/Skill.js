const { supabaseAdmin } = require("../config/supabase");
const { query } = require("../config/db");

const TABLE = "skills";

const Skill = {
  tableName: TABLE,

  async findAll({ limit = 50, offset = 0 } = {}) {
    const { rows } = await query(
      `SELECT * FROM ${TABLE} ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await query(`SELECT * FROM ${TABLE} WHERE id = $1 LIMIT 1`, [id]);
    return rows[0] || null;
  },

  async findByName(name) {
    const { rows } = await query(`SELECT * FROM ${TABLE} WHERE name = $1 LIMIT 1`, [name]);
    return rows[0] || null;
  },

  async create({ name, description, level }) {
    const { rows } = await query(
      `INSERT INTO ${TABLE} (name, description, level) VALUES ($1, $2, $3) RETURNING *`,
      [name, description || null, level]
    );
    return rows[0];
  },

  async update(id, { name, description, level }) {
    const { rows } = await query(
      `UPDATE ${TABLE}
         SET name = COALESCE($2, name),
             description = COALESCE($3, description),
             level = COALESCE($4, level),
             updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, name, description, level]
    );
    return rows[0] || null;
  },

  async remove(id) {
    const { rowCount } = await query(`DELETE FROM ${TABLE} WHERE id = $1`, [id]);
    return rowCount > 0;
  },

  // Supabase-js variant kept for reference (realtime, RLS, etc.)
  _supabase: () => supabaseAdmin.from(TABLE),
};

module.exports = Skill;
