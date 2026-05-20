# Final Evaluation — Integration Guide

This rubric covers **PostgreSQL + Prisma**, **Multer + Cloudinary (form-data)**, **unit testing**, and **deployment**. Your Sprinto repo already has pieces in place; this document explains how they connect and the order to implement them.

## What you already have

| Piece | Location | Status |
|-------|----------|--------|
| Prisma schema (PostgreSQL) | `prisma/schema.prisma` | Defined — not wired to Express API yet |
| Prisma client helper | `lib/prisma.js` | Used by Next.js app only |
| Raw PostgreSQL (`pg`) | `config/pg.js` | Optional analytics query |
| Express REST API | `server.js`, `routes/*`, `controllers/*` | Uses **MongoDB** via `data/store.js` |
| MongoDB models | `models/*.js` | Current source of truth for API |

**Goal for final eval:** Move (or mirror) domain CRUD to **PostgreSQL via Prisma**, add **file uploads** for avatars/attachments, add **tests**, then **deploy** the Express server.

---

## Architecture (how everything connects)

```mermaid
flowchart LR
  subgraph client
    SPA["public/ SPA"]
    Next["Next.js app"]
  end

  subgraph express["Express server.js"]
    Multer["multer middleware"]
    Routes["routes/controllers"]
    Prisma["Prisma Client"]
    PG["pg pool optional"]
  end

  subgraph external
    PGDB[(PostgreSQL)]
    Cloudinary[(Cloudinary CDN)]
    Mongo[(MongoDB sessions)]
  end

  SPA -->|JSON + multipart| Routes
  Next -->|Prisma direct| Prisma
  Routes --> Multer
  Multer -->|buffer/stream| Cloudinary
  Routes --> Prisma
  Prisma --> PGDB
  Routes --> PG
  PG --> PGDB
  express --> Mongo
  Cloudinary -->|secure_url| Routes
```

---

## Step-by-step checklist (follow in this order)

### Phase 1 — PostgreSQL + Prisma foundation

1. **Install dependencies**
   ```bash
   npm install @prisma/client
   npm install -D prisma
   ```

2. **Create a PostgreSQL database**
   - Local: [Docker](https://hub.docker.com/_/postgres) or [Neon](https://neon.tech) / [Supabase](https://supabase.com) free tier.
   - Copy connection string into `.env`:
     ```env
     DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/sprinto?schema=public"
     ```

3. **Generate client and push schema**
   ```bash
   npx prisma generate
   npx prisma db push
   # or for migrations: npx prisma migrate dev --name init
   ```

4. **Create a shared Prisma singleton for Express** (CommonJS, mirrors `lib/prisma.js`):
   - Add `config/prisma.js` that exports `prisma` from `@prisma/client`.
   - Use it in controllers instead of `require("../data/store")` for CRUD you want graded.

5. **Map existing API to Prisma CRUD** (one resource at a time):

   | HTTP | Prisma operation | Example |
   |------|------------------|---------|
   | `GET /api/issues` | `findMany` | `prisma.issue.findMany({ where: { projectId } })` |
   | `POST /api/issues` | `create` | `prisma.issue.create({ data: { ... } })` |
   | `PATCH /api/issues/:id` | `update` | `prisma.issue.update({ where: { id }, data })` |
   | `DELETE /api/issues/:id` | `delete` | `prisma.issue.delete({ where: { id } })` |

   Start with **issues**, then sprints, then team/users. Keep MongoDB only for **sessions** until you migrate auth.

6. **Deep Prisma topics to demonstrate**
   - Relations: `include: { assignee: true, sprint: true }`
   - Transactions: `prisma.$transaction([...])` when moving issues on sprint complete
   - Filtering: `where`, `orderBy`, `skip`/`take` for backlog pagination
   - Raw SQL (optional): `prisma.$queryRaw` — complements `config/pg.js`

7. **Seed data for demos**
   ```bash
   npx prisma db seed
   ```
   Add `"prisma": { "seed": "node prisma/seed.js" }` in `package.json` and a `prisma/seed.js` script.

---

### Phase 2 — Multer + Cloudinary (multipart form-data)

1. **Install**
   ```bash
   npm install multer cloudinary
   ```

2. **Environment**
   ```env
   CLOUDINARY_CLOUD_NAME=your_cloud
   CLOUDINARY_API_KEY=your_key
   CLOUDINARY_API_SECRET=your_secret
   ```

3. **Configure Cloudinary** — `config/cloudinary.js`
   - `cloudinary.v2.config({ cloud_name, api_key, api_secret })`
   - Helper `uploadBuffer(fileBuffer, folder)` using `upload_stream` or `uploader.upload`.

4. **Multer middleware** — `middleware/upload.js`
   - `memoryStorage()` (keeps file in RAM for Cloudinary upload; no disk writes on server).
   - Export `upload.single("avatar")` or `upload.array("attachments", 5)`.

5. **Route pattern** (router-level middleware before controller):
   ```js
   router.patch(
     "/:id/avatar",
     requireAuth,
     upload.single("avatar"),
     issueController.uploadAvatar
   );
   ```

6. **Controller flow**
   - Read `req.file` (buffer, mimetype, originalname).
   - Upload to Cloudinary → get `secure_url`.
   - `prisma.user.update({ where: { id }, data: { imageUrl: secure_url } })` or store on `Issue` if you add an `attachments` JSON field.

7. **Client (form-data)**
   - Do **not** send `Content-Type: application/json` for uploads.
   - Use `FormData`: `formData.append("avatar", fileInput.files[0])`.
   - `fetch(url, { method: "PATCH", body: formData, credentials: "include" })`.

8. **Extend schema if needed** (optional)
   ```prisma
   model Issue {
     // ...
     attachmentUrl String?
   }
   ```
   Run `npx prisma migrate dev --name add_attachment`.

---

### Phase 3 — Unit testing

1. **Install**
   ```bash
   npm install -D jest supertest
   ```
   Or Vitest: `npm install -D vitest supertest`.

2. **Test database**
   - Use a separate DB: `DATABASE_URL_TEST=...`
   - In tests: `prisma migrate reset --force` or truncate tables in `beforeEach`.

3. **Extract app for supertest** — refactor `server.js`:
   - `app.js` — creates `express()` + middleware + routes (no `listen`).
   - `server.js` — `require("./app")` and `server.listen(PORT)`.
   - Tests: `const request = require("supertest")(require("../app"));`

4. **What to test (rubric-friendly)**
   - `POST /api/issues` → 201 + body shape
   - `PATCH /api/issues/:id` → 404 for missing id
   - Auth middleware → 401 without session/token
   - Upload route → mock Cloudinary, assert DB `imageUrl` updated

5. **Scripts in `package.json`**
   ```json
   "test": "jest --runInBand",
   "test:watch": "jest --watch"
   ```

6. **Run before deploy**
   ```bash
   npm test
   ```

---

### Phase 4 — Deployment

Your **Express + Socket.io** app is a long-running Node process. Deploy it differently from the Next.js frontend.

| Platform | Best for | Notes |
|----------|----------|-------|
| **Render** | Express API | Web Service, `npm start`, env vars for `DATABASE_URL`, Cloudinary |
| **Railway / Fly.io** | Express + Postgres addon | Simple Postgres + app in one project |
| **AWS** | Production | EC2 or ECS + RDS PostgreSQL; S3 optional instead of Cloudinary |
| **Vercel** | Next.js frontend only | Serverless; **not** ideal for persistent Socket.io unless separated |

**Recommended split for Sprinto:**
- **Render/Railway**: `server.js` (API + `public/` SPA)
- **Vercel** (optional): Next.js marketing/dashboard if you use that stack
- **Neon/Supabase**: Managed PostgreSQL (`DATABASE_URL`)
- **MongoDB Atlas**: Keep `MONGODB_URI` for sessions until you switch session store to Postgres/Redis

**Deploy checklist**

1. Set all env vars on the host (never commit `.env`).
2. `npx prisma migrate deploy` in build/start command.
3. `npm start` → `node server.js`, bind `process.env.PORT`.
4. Enable HTTPS; set `cookie.secure: true` in production session config.
5. CORS: if SPA is on another domain, allow origin explicitly.
6. Health route: `GET /health` → `{ ok: true }` for platform probes.

**Example Render start command**
```bash
npx prisma migrate deploy && node server.js
```

---

## Environment variables (complete list)

```env
# Server
PORT=3000
NODE_ENV=development
SESSION_SECRET=change-me

# PostgreSQL + Prisma
DATABASE_URL=postgresql://...

# MongoDB (sessions — current stack)
MONGODB_URI=mongodb://...

# Optional raw pg analytics
PG_CONNECTION_STRING=postgresql://...

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# JWT (if used)
JWT_SECRET=

# Test only
DATABASE_URL_TEST=postgresql://...
```

---

## Suggested demo flow for evaluators

1. Show `prisma/schema.prisma` and run `npx prisma studio`.
2. Create issue via `POST /api/issues` (JSON) — data in Postgres.
3. Upload avatar via `PATCH` with `multipart/form-data` — file on Cloudinary, URL in Postgres.
4. Run `npm test` — green suite.
5. Open deployed URL on Render — same flows against production DB.

---

## File map (what you will add)

```
config/
  prisma.js          ← Prisma singleton for Express
  cloudinary.js      ← Cloudinary config + upload helper
middleware/
  upload.js          ← multer memory storage
prisma/
  seed.js            ← demo data
tests/
  issues.test.js     ← supertest + jest
app.js               ← express app without listen (for tests)
.env.example         ← all variables documented
```

---

## Relation to `MIGRATION_SEQUENCE.md`

| Earlier phase | Final eval extension |
|---------------|----------------------|
| Middleware | Add `upload.js` as router-level middleware |
| MongoDB store | Replace gradually with Prisma CRUD |
| `config/pg.js` | Optional; prefer Prisma `$queryRaw` for new SQL |
| Socket.io | Keep; still works after Prisma migration |
| SSR/EJS | Unchanged |

---

## Quick commands reference

```bash
# Prisma
npx prisma generate
npx prisma db push
npx prisma studio
npx prisma migrate dev --name describe_change

# Run app
npm run dev

# Test
npm test

# Deploy prep
npx prisma migrate deploy
```
