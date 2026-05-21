# What you need to do on your side

The codebase now uses **PostgreSQL + Prisma** for all app data (users, sprints, issues, team). Follow these steps in order.

---

## 1. Install dependencies

```bash
cd sprinto-main
npm install
```

This installs Prisma, Multer, Cloudinary, Jest, and Supertest (added to `package.json`).

---

## 2. Create PostgreSQL database

Pick one:

| Option | How |
|--------|-----|
| **Neon** (free) | https://neon.tech → create project → copy connection string |
| **Supabase** (free) | https://supabase.com → Project Settings → Database URI |
| **Local Docker** | `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=sprinto postgres:16` |

---

## 3. Create `.env` file

Copy the template:

```bash
copy .env.example .env
```

Edit `.env` — **minimum required**:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/sprinto?schema=public"
SESSION_SECRET=any-long-random-string
JWT_SECRET=any-long-random-string
```

**Optional but recommended:**

```env
# Persistent login sessions (without this, sessions reset on server restart)
MONGODB_URI=mongodb://127.0.0.1:27017/sprinto

# Avatar uploads (without this, /api/team/:id/avatar returns 503)
CLOUDINARY_CLOUD_NAME=your_cloud
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret

# Separate DB for tests (recommended)
DATABASE_URL_TEST=postgresql://USER:PASSWORD@HOST:5432/sprinto_test?schema=public
```

Get Cloudinary credentials: https://cloudinary.com/console (free tier).

---

## 4. Push schema and generate client

```bash
npx prisma generate
npx prisma db push
```

Optional demo data:

```bash
npm run db:seed
```

Login after seed (all use password **password123**):

| Email | Role |
|-------|------|
| admin@sprinto.local | admin |
| manager@sprinto.local | manager |
| demo@sprinto.local | member |

Demo includes 3 sprints, 12+ issues, and 4 team members. On the login page, click **Sign in with demo account**.

Browse data:

```bash
npm run db:studio
```

---

## 5. Run the app

```bash
npm run dev
```

Open http://localhost:3000 — sign up or use seed credentials.

---

## 6. Run tests (after DB is ready)

```bash
npm test
```

Tests use `DATABASE_URL_TEST` if set, otherwise `DATABASE_URL`. They wipe tables between tests.

---

## 7. Test avatar upload (optional)

With Cloudinary env vars set, use Postman or curl:

```bash
curl -X PATCH http://localhost:3000/api/team/MEMBER_ID/avatar ^
  -H "Cookie: token=YOUR_JWT" ^
  -F "avatar=@C:\path\to\photo.jpg"
```

Replace `MEMBER_ID` from `GET /api/team` and use a valid auth cookie from login.

---

## 8. Deploy (when ready)

**Render / Railway** (recommended for this Express app):

1. Connect GitHub repo
2. Set env vars: `DATABASE_URL`, `SESSION_SECRET`, `JWT_SECRET`, `NODE_ENV=production`
3. **Remove `MONGODB_URI`** from Render unless you use **MongoDB Atlas** (do not use `127.0.0.1` — that crashes deploys)
4. Build command: `npm install && npx prisma generate && npx prisma db push`
5. Start command: `node server.js`

Use **Neon** or **Supabase** for production `DATABASE_URL`.

Login still works without Mongo (JWT cookie + in-memory sessions). For persistent sessions across restarts, add a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster and set `MONGODB_URI=mongodb+srv://...`.

---

## What changed in the repo

| Area | Change |
|------|--------|
| `prisma/schema.prisma` | New schema: User, Sprint, Issue, TeamMember (no Clerk/Project) |
| `data/store.js` | All CRUD via Prisma |
| `config/prisma.js` | Prisma client singleton |
| `config/db.js` | Connects Postgres (required); Mongo optional for sessions |
| `middleware/requireAuth.js` | Uses Prisma store, not Mongoose |
| `config/cloudinary.js` + `middleware/upload.js` | File upload pipeline |
| `PATCH /api/team/:id/avatar` | Multer → Cloudinary → DB |
| `app.js` + `server.js` | Split for testing |
| `tests/issues.test.js` | Jest + Supertest |

Old Mongoose `models/*.js` are unused by the API now but left in the repo for reference.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `DATABASE_URL is required` | Add `.env` with valid Postgres URL |
| `Prisma Client not generated` | Run `npx prisma generate` |
| `P1001 Can't reach database` | Check Postgres is running / Neon project is active |
| Upload returns 503 | Set all three `CLOUDINARY_*` variables |
| Sessions lost on restart | Set `MONGODB_URI` or accept in-memory sessions for dev |
| Tests skipped | Set `DATABASE_URL` or `DATABASE_URL_TEST` |

---

## Evaluator demo script

1. `npx prisma studio` — show tables
2. `npm run db:seed` — show seed data
3. Sign in → create sprint → create issue → drag on board
4. `GET /api/team/analytics` — role counts from Prisma
5. Upload team avatar (if Cloudinary configured)
6. `npm test` — green tests
7. Show deployed URL on Render
