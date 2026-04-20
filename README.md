# Nodejs Skill CRUD

A Node.js REST API for managing **Skills** (create / read / update / delete) backed by **Supabase** (Postgres). Comes with Swagger docs, Joi validation, JWT auth scaffold, and a plain-SQL migrations runner.

---

## What you need (prerequisites)

| Thing | Version | Why |
|-------|---------|-----|
| **Node.js** | ≥ 18 | Runtime |
| **npm** | ≥ 9 (ships with Node) | Package manager |
| **Supabase account** | free tier works | Hosted Postgres + REST/auth/realtime |
| A terminal | any | To run the commands |

From your Supabase project dashboard you'll need **4 values** (kept in `.env`):

1. `SUPABASE_URL` — *Project Settings → API* (e.g. `https://xxxxx.supabase.co`)
2. `SUPABASE_ANON_KEY` — *Project Settings → API*
3. `SUPABASE_SERVICE_ROLE_KEY` — *Project Settings → API* (server-only, keep secret)
4. `DATABASE_URL` — *Project Settings → Database → Connection string → URI*
   - Use **Session pooler** (port `5432`) for this project
   - Example: `postgresql://postgres.<ref>:<password>@aws-1-<region>.pooler.supabase.com:5432/postgres`

> ⚠️ `SUPABASE_URL` is the **HTTPS URL**. The `postgresql://...` string goes in `DATABASE_URL`, not `SUPABASE_URL`.

---

## What we used (tech stack)

| Layer | Package | Purpose |
|-------|---------|---------|
| Runtime | Node.js (CommonJS) | Server runtime |
| Framework | `express` 5 | HTTP server + routing |
| Database (REST) | `@supabase/supabase-js` | Supabase REST / auth / realtime / storage |
| Database (SQL) | `pg` | Direct Postgres pool for server-side SQL |
| Validation | `joi` | Request body / params / query validation |
| Auth | `jsonwebtoken` + `bcrypt` | JWT signing + password hashing (scaffolded) |
| Docs | `swagger-jsdoc` + `swagger-ui-express` | OpenAPI 3.0 docs at `/api-docs` |
| CORS | `cors` | Cross-origin requests |
| Form parse | `express-form-data` | Multipart form parsing |
| Env | `dotenv` | Load `.env` into `process.env` |
| Dev | `nodemon` | Hot-reload during development |

**Architecture:** `Route → Middleware (Joi/JWT) → Controller → Service → Model → Postgres`

---

## How to start (step-by-step)

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment variables
```bash
cp .env.example .env
```
Open `.env` and paste your 4 Supabase values (see *What you need* above).

### 3. Verify the database connections
```bash
npm run db:check
```
Expected output:
```
== Supabase REST (supabase-js) ==
OK supabase-js connected

== Postgres (pg pool) ==
OK pg pool connected
```
If either fails, fix `.env` before moving on.

### 4. Run migrations (creates the `skills` table)
```bash
npm run db:migrate
```

### 5. (Optional) Seed sample data
```bash
npm run seed:skills
```

### 6. Start the dev server
```bash
npm run dev
```

You should see:
```
[db] connected @ 2026-04-20T...
[server] listening on http://localhost:3000
[docs]   http://localhost:3000/api-docs
```

---

## Where to open in your browser

| URL | What it is |
|-----|------------|
| <http://localhost:3000/api-docs> | Swagger UI — try every endpoint from the browser |
| <http://localhost:3000/api/health> | Health check |
| <http://localhost:3000/api/skill> | List all skills (JSON) |

---

## API endpoints

| Method | Path | Body |
|--------|------|------|
| `POST`   | `/api/skill`     | `{ "name": "React", "description": "UI lib", "level": "intermediate" }` |
| `GET`    | `/api/skill`     | — (supports `?limit=50&offset=0`) |
| `GET`    | `/api/skill/:id` | — |
| `PUT`    | `/api/skill/:id` | any subset of `{ name, description, level }` |
| `DELETE` | `/api/skill/:id` | — |

`level` must be one of: `beginner`, `intermediate`, `advanced`.

All responses use the envelope:
```json
{ "isSuccess": true, "result": {}, "message": "...", "statusCode": 200 }
```

### Example: create a skill with curl
```bash
curl -X POST http://localhost:3000/api/skill \
  -H "Content-Type: application/json" \
  -d '{"name":"React","description":"UI library","level":"intermediate"}'
```

---

## All available npm scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the server with hot-reload (`nodemon`) |
| `npm start` | Start in production mode |
| `npm run db:check` | Ping both `supabase-js` and the `pg` pool |
| `npm run db:migrate` | Apply any new `.sql` files in `scripts/migrations/` |
| `npm run seed:skills` | Insert sample skills |

---

## Project layout

```
index.js                   App entry (Express + Swagger + routes)
config/
  supabase.js              Supabase clients (admin + public)
  db.js                    pg Pool + query() helper
  swagger.js               OpenAPI spec setup
  jwtTokenKey.js           JWT config from .env
classes/Response.js        { isSuccess, result, message, statusCode } envelope
controllers/               Request handlers (thin)
services/                  Business logic + DB orchestration
models/                    Table accessors (pg queries)
routes/                    Express routers + @openapi annotations
validations/               Joi schemas
middlewares/               Joi + JWT middleware
constants/                 Per-domain message constants
scripts/
  checkConnection.js       Tests both DB clients
  runMigrations.js         Applies .sql files, tracks in _migrations table
  migrations/*.sql         Plain SQL migrations
  seeds/                   Seed scripts
```

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env` | You didn't fill in `.env`. Copy from `.env.example`. |
| `DATABASE_URL missing in .env` | Paste the Postgres URI from Supabase → Database → Connection string. |
| `getaddrinfo ENOTFOUND` on `db:check` | Wrong `DATABASE_URL` host. Use the pooler host shown in the Supabase dashboard. |
| `relation "skills" does not exist` | Run `npm run db:migrate`. |
| Swagger at `/api-docs` is empty | Route files must have `@openapi` JSDoc blocks — see `routes/skillRoutes.js`. |

---

## Further reading

- [NODESKILL.md](NODESKILL.md) — architecture rules & coding standards for this repo
- [SKILL.md](SKILL.md) — a shareable, self-contained prompt to recreate this whole project elsewhere
