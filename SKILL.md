# SKILL — Node.js + Supabase Skill CRUD (Shareable Setup Prompt)

> **How to use this file**
> Send this single file to your friend. Tell them to open it inside Claude Code (or paste its contents to any Claude chat) with a prompt like:
>
> > *"Follow this SKILL.md exactly. Create the project in my current directory. Stop after `npm run db:check` prints two green ticks."*
>
> The file is self-contained: every file's full contents and every command are inline below.

---

## 0. What you'll build

A Node.js REST API with:

- **Express 5** (CommonJS)
- **Supabase** as the database — accessed two ways:
  - `@supabase/supabase-js` for REST / auth / realtime / storage
  - `pg` pool for direct SQL (server-side, bypasses RLS)
- **Joi** validation, **JWT** auth scaffold, **bcrypt** password hashing
- **Swagger** docs at `/api-docs`
- Full **CRUD** for a `Skill` resource (`name`, `description`, `level`)
- Plain-SQL migrations runner (`scripts/migrations/*.sql`)

Folder layout:

```
index.js                  config/       classes/       constants/
controllers/              services/     models/        routes/
validations/              middlewares/  scripts/       public/
.env  .env.example  .gitignore  package.json  README.md  NODESKILL.md
```

---

## 1. Prerequisites (for your friend)

1. Node.js ≥ 18
2. A Supabase project — grab from the dashboard:
   - **Project Settings → API** → `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - **Project Settings → Database → Connection string → URI** → `DATABASE_URL`
     (use the **Session pooler** on port `5432` for long-running Node, **Transaction pooler** on `6543` for serverless)

> **Warning:** `SUPABASE_URL` must be an HTTPS URL like `https://xxxxx.supabase.co`. Do NOT put the Postgres `postgresql://...` string there — that goes in `DATABASE_URL`.

---

## 2. Files to create (copy verbatim)

### `package.json`

```json
{
  "name": "nodejs-skill-crud",
  "version": "1.0.0",
  "description": "Node.js REST API for Skill CRUD with Supabase (supabase-js + pg pool)",
  "main": "index.js",
  "scripts": {
    "start": "node index.js",
    "dev": "nodemon index.js",
    "db:check": "node scripts/checkConnection.js",
    "db:migrate": "node scripts/runMigrations.js",
    "seed:skills": "node scripts/seeds/seedSkills.js"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.45.0",
    "bcrypt": "^5.1.1",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^5.0.0",
    "express-form-data": "^2.0.23",
    "joi": "^17.13.3",
    "jsonwebtoken": "^9.0.2",
    "pg": "^8.12.0",
    "swagger-jsdoc": "^6.2.8",
    "swagger-ui-express": "^5.0.1"
  },
  "devDependencies": {
    "nodemon": "^3.1.4"
  }
}
```

### `.env.example`

```env
PORT=3000
NODE_ENV=development

SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

DATABASE_URL=postgresql://postgres:YOUR-PASSWORD@db.YOUR-PROJECT-REF.supabase.co:5432/postgres

JWT_SECRET=change-me-to-a-long-random-string
JWT_EXPIRES_IN=7d
```

### `.env`

Copy `.env.example` to `.env` and fill values. **Never commit `.env`.**

### `.gitignore`

```gitignore
node_modules/
.env
.env.*.local
npm-debug.log*
.DS_Store
logs/
*.log
coverage/
dist/
build/
```

### `index.js`

```js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const formData = require("express-form-data");

const routes = require("./routes");
const { mountSwagger } = require("./config/swagger");
const { pool } = require("./config/db");
const Response = require("./classes/Response");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(formData.parse());
app.use(express.static("public"));

mountSwagger(app);
app.use("/api", routes);

app.use((_req, res) => {
  res.status(404).json(Response.sendResponse(false, null, "Route not found", 404));
});

app.use((err, _req, res, _next) => {
  const status = err.statusCode || 500;
  console.error("[error]", err.message);
  res.status(status).json(Response.sendResponse(false, null, err.message, status));
});

async function start() {
  try {
    const { rows } = await pool.query("SELECT NOW() as now");
    console.log(`[db] connected @ ${rows[0].now}`);
  } catch (err) {
    console.error("[db] connection failed:", err.message);
  }

  app.listen(PORT, () => {
    console.log(`[server] listening on http://localhost:${PORT}`);
    console.log(`[docs]   http://localhost:${PORT}/api-docs`);
  });
}

start();
```

### `config/supabase.js`

```js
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

const supabaseAdmin = new Proxy({}, { get: (_t, p) => getAdminClient()[p] });
const supabasePublic = new Proxy({}, { get: (_t, p) => getPublicClient()[p] });

module.exports = { supabaseAdmin, supabasePublic, getAdminClient, getPublicClient };
```

### `config/db.js`

```js
const { Pool } = require("pg");
require("dotenv").config();

const { DATABASE_URL, NODE_ENV } = process.env;

if (!DATABASE_URL) {
  console.warn("[pg] DATABASE_URL missing in .env");
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on("error", (err) => {
  console.error("[pg] unexpected pool error:", err.message);
});

async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  if (NODE_ENV !== "production") {
    console.log("[pg]", { text, rows: res.rowCount, ms: Date.now() - start });
  }
  return res;
}

module.exports = { pool, query };
```

### `config/jwtTokenKey.js`

```js
require("dotenv").config();

module.exports = {
  secret: process.env.JWT_SECRET || "change-me",
  expiresIn: process.env.JWT_EXPIRES_IN || "7d",
};
```

### `config/swagger.js`

```js
const swaggerJSDoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Nodejs Skill CRUD API",
      version: "1.0.0",
      description: "Express 5 + Supabase (supabase-js + pg pool) REST API for Skill CRUD.",
    },
    servers: [{ url: "/api", description: "API base path" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        ApiEnvelope: {
          type: "object",
          properties: {
            isSuccess: { type: "boolean" },
            result: {},
            message: { type: "string" },
            statusCode: { type: "integer" },
          },
        },
        Skill: {
          type: "object",
          properties: {
            id: { type: "integer" },
            name: { type: "string" },
            description: { type: "string", nullable: true },
            level: { type: "string", enum: ["beginner", "intermediate", "advanced"] },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
      },
    },
  },
  apis: ["./routes/*.js"],
};

const swaggerSpec = swaggerJSDoc(options);

function mountSwagger(app) {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

module.exports = { mountSwagger, swaggerSpec };
```

### `classes/Response.js`

```js
class Response {
  static sendResponse(isSuccess, result, message, statusCode) {
    return { isSuccess, result, message, statusCode };
  }
}

module.exports = Response;
```

### `constants/skillControllerConstants.js`

```js
module.exports = {
  SKILL_CREATED: "Skill created successfully",
  SKILL_FETCHED: "Skill fetched successfully",
  SKILLS_FETCHED: "Skills fetched successfully",
  SKILL_UPDATED: "Skill updated successfully",
  SKILL_DELETED: "Skill deleted successfully",
  SKILL_NOT_FOUND: "Skill not found",
  SKILL_ALREADY_EXISTS: "Skill with this name already exists",
};
```

### `middlewares/joi/joiMiddleware.js`

```js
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
```

### `middlewares/jsonwebtoken/jwtMiddleware.js`

```js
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
```

### `models/Skill.js`

```js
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

  _supabase: () => supabaseAdmin.from(TABLE),
};

module.exports = Skill;
```

### `validations/skillValidations.js`

```js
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
```

### `services/skillService.js`

```js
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

module.exports = { createSkill, listSkills, getSkillById, updateSkill, deleteSkill };
```

### `controllers/SkillController.js`

```js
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
```

### `routes/skillRoutes.js`

```js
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
 *       201: { description: Skill created }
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
```

### `routes/index.js`

```js
const express = require("express");
const skillRoutes = require("./skillRoutes");

const router = express.Router();

router.get("/health", (_req, res) => {
  res.json({ isSuccess: true, result: { status: "ok" }, message: "Service healthy", statusCode: 200 });
});

router.use("/skill", skillRoutes);

module.exports = router;
```

### `scripts/migrations/001_create_skills.sql`

```sql
CREATE TABLE IF NOT EXISTS skills (
  id          BIGSERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  level       VARCHAR(20) NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skills_level ON skills(level);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_skills_updated_at ON skills;
CREATE TRIGGER trg_skills_updated_at
BEFORE UPDATE ON skills
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
```

### `scripts/runMigrations.js`

```js
const fs = require("fs");
const path = require("path");
const { pool } = require("../config/db");

async function run() {
  const dir = path.join(__dirname, "migrations");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

  const client = await pool.connect();
  try {
    await client.query(
      `CREATE TABLE IF NOT EXISTS _migrations (
         id SERIAL PRIMARY KEY,
         name TEXT UNIQUE NOT NULL,
         run_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
       )`
    );

    for (const file of files) {
      const { rows } = await client.query(`SELECT 1 FROM _migrations WHERE name = $1`, [file]);
      if (rows.length) {
        console.log(`[migrate] skip ${file} (already applied)`);
        continue;
      }
      const sql = fs.readFileSync(path.join(dir, file), "utf8");
      console.log(`[migrate] applying ${file}`);
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query(`INSERT INTO _migrations (name) VALUES ($1)`, [file]);
        await client.query("COMMIT");
        console.log(`[migrate] OK ${file}`);
      } catch (err) {
        await client.query("ROLLBACK");
        console.error(`[migrate] FAIL ${file}:`, err.message);
        throw err;
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

### `scripts/checkConnection.js`

```js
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
    console.log("OK supabase-js connected");
    if (error) console.log(`  note: ${error.message}`);
    if (data) console.log("  sample rows:", data.length);
  } catch (err) {
    console.error("FAIL supabase-js:", err.message);
    exitCode = 1;
  }

  console.log("\n== Postgres (pg pool) ==");
  try {
    const { rows } = await pool.query("SELECT NOW() as now, current_database() as db");
    console.log("OK pg pool connected");
    console.log("  server time:", rows[0].now);
    console.log("  database:", rows[0].db);
  } catch (err) {
    console.error("FAIL pg pool:", err.message);
    exitCode = 1;
  } finally {
    await pool.end();
  }

  process.exit(exitCode);
})();
```

### `scripts/seeds/seedSkills.js`

```js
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
      console.log(`seeded ${s.name}`);
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
```

---

## 3. Setup commands (run in order)

```bash
# 1. Install dependencies
npm install

# 2. Copy env template and fill in real Supabase values
cp .env.example .env
# then edit .env

# 3. Verify both connections (supabase-js + pg pool)
npm run db:check
# Expected: two OK lines. If either fails, fix .env before continuing.

# 4. Create the skills table
npm run db:migrate

# 5. (Optional) Seed sample data
npm run seed:skills

# 6. Start the API
npm run dev
```

Then open:
- **Docs:** http://localhost:3000/api-docs
- **Health:** http://localhost:3000/api/health
- **List skills:** http://localhost:3000/api/skill

---

## 4. API reference

| Method | Path              | Body                                                                       |
|--------|-------------------|----------------------------------------------------------------------------|
| POST   | `/api/skill`      | `{ "name": "React", "description": "UI lib", "level": "intermediate" }`    |
| GET    | `/api/skill`      | —                                                                          |
| GET    | `/api/skill/:id`  | —                                                                          |
| PUT    | `/api/skill/:id`  | any subset of `{ name, description, level }`                               |
| DELETE | `/api/skill/:id`  | —                                                                          |

All responses follow the envelope: `{ isSuccess, result, message, statusCode }`.

---

## 5. Adding another resource (e.g. "Product")

1. Add SQL migration `scripts/migrations/002_create_products.sql`
2. Create `models/Product.js` (mirror `Skill.js`, swap table/fields)
3. Create `validations/productValidations.js`
4. Create `services/productService.js`
5. Create `controllers/ProductController.js`
6. Create `routes/productRoutes.js` with `@openapi` annotations
7. Register in `routes/index.js`: `router.use("/product", productRoutes)`
8. `npm run db:migrate`

---

## 6. Architecture rules (stick to these)

- **Request flow:** Route → (Joi / JWT middleware) → Controller → Service → Model → Postgres
- **Controllers:** only extract req data, call service, wrap in `Response.sendResponse`. No DB calls, no business logic.
- **Services:** export named functions. Throw errors with `.statusCode` for HTTP mapping.
- **Models:** parameterized `pg` queries (`$1, $2`). Use `supabase-js` only when you need auth, RLS, realtime, or storage.
- **Validation:** Joi schemas per domain, applied via `JoiMiddleWare(schema, "body"|"query"|"params")`.
- **Naming:** Controllers/Models PascalCase files, services/routes/validations camelCase files. DB tables snake_case plural.

---

## 7. Prompt your friend can paste to Claude

> I have a file called `SKILL.md` in my current directory. Read it. Then:
>
> 1. Create every file listed under "Files to create" with the exact contents shown.
> 2. Stop. Ask me to fill in `.env` (Supabase URL, anon key, service role key, Postgres DATABASE_URL).
> 3. After I confirm `.env` is filled, run `npm install`, then `npm run db:check`. If both checks say OK, run `npm run db:migrate` and `npm run seed:skills`.
> 4. Start the server with `npm run dev` and print the URLs.
>
> Do not invent extra files or change the folder layout.
