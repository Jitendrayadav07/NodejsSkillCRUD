const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

let _admin = null;
let _public = null;

function getAdminClient() {
  if (_admin) return _admin;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env");
  }
  _admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _admin;
}

function getPublicClient() {
  if (_public) return _public;
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be set in .env");
  }
  _public = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _public;
}

// Proxy objects so callers can do `supabaseAdmin.from("skills")` without an extra call.
const supabaseAdmin = new Proxy({}, {
  get: (_t, prop) => getAdminClient()[prop],
});

const supabasePublic = new Proxy({}, {
  get: (_t, prop) => getPublicClient()[prop],
});

module.exports = { supabaseAdmin, supabasePublic, getAdminClient, getPublicClient };
