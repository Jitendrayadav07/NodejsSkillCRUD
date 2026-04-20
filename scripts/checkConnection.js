require("dotenv").config();
const { pool } = require("../config/db");
const { supabaseAdmin } = require("../config/supabase");

(async () => {
  let exitCode = 0;

  console.log("\n== Supabase REST (supabase-js) ==");
  try {
    const { data, error } = await supabaseAdmin.from("skills").select("id").limit(1);
    const benignCodes = ["PGRST116", "PGRST205", "42P01"];
    const benignMessage = /does not exist|Could not find the table|schema cache/i;
    if (error && !benignCodes.includes(error.code) && !benignMessage.test(error.message)) {
      throw error;
    }
    console.log("✓ supabase-js connected");
    if (error) console.log(`  note: ${error.message}`);
    if (data) console.log("  sample rows:", data.length);
  } catch (err) {
    console.error("✗ supabase-js failed:", err.message);
    exitCode = 1;
  }

  console.log("\n== Postgres (pg pool) ==");
  try {
    const { rows } = await pool.query("SELECT NOW() as now, current_database() as db");
    console.log("✓ pg pool connected");
    console.log("  server time:", rows[0].now);
    console.log("  database:", rows[0].db);
  } catch (err) {
    console.error("✗ pg pool failed:", err.message);
    exitCode = 1;
  } finally {
    await pool.end();
  }

  process.exit(exitCode);
})();
