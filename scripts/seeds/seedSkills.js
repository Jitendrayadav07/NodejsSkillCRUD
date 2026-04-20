require("dotenv").config();
const { pool, query } = require("../../config/db");

const SEED = [
  { name: "JavaScript", description: "Core language for web dev", level: "intermediate" },
  { name: "Node.js", description: "Server-side JS runtime", level: "intermediate" },
  { name: "PostgreSQL", description: "Relational database", level: "beginner" },
  { name: "Supabase", description: "Open source Firebase alternative", level: "beginner" },
];

(async () => {
  try {
    for (const s of SEED) {
      await query(
        `INSERT INTO skills (name, description, level)
         VALUES ($1, $2, $3)
         ON CONFLICT (name) DO NOTHING`,
        [s.name, s.description, s.level]
      );
      console.log(`✓ seeded ${s.name}`);
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
