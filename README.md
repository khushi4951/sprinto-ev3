# Sprinto — Sprint Management

Full-stack sprint management app: **Express REST API**, **vanilla JS SPA**, **PostgreSQL + Prisma**, **JWT + sessions**, and **Socket.io** for live board updates.

## Tech stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js |
| Server | Express 5 |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | bcrypt, JWT, express-session |
| Real-time | Socket.io |
| Client | HTML, CSS, ES modules (`/public`) |
| Tests | Jest, Supertest |

## Features

- User sign-up, login, logout (JWT + session cookie)
- Sprint create, start, complete (one active sprint at a time)
- Kanban board with drag-and-drop (Todo → In Progress → Done)
- Backlog grouped by sprint
- Team members and issue assignees
- Team role analytics (`GET /api/team/analytics`)
- Responsive layout (mobile sidebar, swipeable board columns)

## Prerequisites

- Node.js 18+
- PostgreSQL database (local, Supabase, or Neon)

---

## Environment variables

Create `.env` from `.env.example`:

```env
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/sprinto?schema=public
SESSION_SECRET=your-session-secret
JWT_SECRET=your-jwt-secret
```

---

## Setup

```bash
npm install
npx prisma generate
npx prisma db push
npm run dev
```

Open **http://localhost:3000**.

Initialize sample data:

```bash
npm run db:seed
```

Default seed account: `admin@sprinto.local` / `password123`

Inspect data:

```bash
npm run db:studio
```

---

## NPM scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start server (port from `PORT`) |
| `npm start` | Production start |
| `npm test` | Run Jest API tests |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Apply schema to database |
| `npm run db:seed` | Run seed script |
| `npm run db:studio` | Open Prisma Studio |

---

## Project structure

```
sprinto-main/
├── server.js              # HTTP server + Socket.io
├── app.js                 # Express app (routes, middleware)
├── config/
│   ├── db.js              # Prisma + DB connect
│   ├── prisma.js          # Prisma client
│   └── session.js         # Session middleware
├── prisma/
│   └── schema.prisma      # User, Sprint, Issue, TeamMember
├── data/
│   └── store.js           # Prisma CRUD layer
├── routes/                # API route modules
├── controllers/           # Request handlers
├── middleware/            # Auth, validate, logger, upload, errors
├── public/                # SPA (HTML, CSS, JS)
├── views/                 # EJS pages (login, dashboard)
└── tests/                 # Jest + Supertest
```

---

## API reference

All responses are JSON. Protected routes require session cookie or `Authorization: Bearer <token>`.

### Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/signup` | Register (`email`, `password`, `name`) |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user |

### Sprints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/sprints` | List sprints |
| POST | `/api/sprints` | Create sprint |
| GET | `/api/sprints/active` | Active sprint |
| POST | `/api/sprints/:id/start` | Start sprint |
| POST | `/api/sprints/:id/complete` | Complete sprint |

### Issues

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/issues` | List issues (`?sprintId=`) |
| POST | `/api/issues` | Create issue |
| PATCH | `/api/issues/:id` | Update issue |
| POST | `/api/issues/:id/move` | Move status (kanban) |
| DELETE | `/api/issues/:id` | Delete issue |

### Team

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/team` | List members |
| POST | `/api/team` | Add member |
| PATCH | `/api/team/:id` | Update member |
| GET | `/api/team/analytics` | Role counts |

### Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | `{ ok: true }` |

---

## Database models

| Model | Purpose |
|-------|---------|
| `User` | App login accounts |
| `Sprint` | Sprint plans (`planned` / `active` / `completed`) |
| `Issue` | Tasks on board/backlog |
| `TeamMember` | Assignable team (linked via `Issue.assigneeId`) |

---

## Deployment (Render)

1. Connect the GitHub repository.
2. Set environment variables: `DATABASE_URL`, `SESSION_SECRET`, `JWT_SECRET`, `NODE_ENV=production`.
3. **Build command:** `npm install && npx prisma generate && npx prisma db push`
4. **Start command:** `node server.js`
5. Do not set `MONGODB_URI` to `localhost` on Render.

---

## Testing

```bash
npm test
```

Uses `DATABASE_URL` from `.env` (tests reset issue/sprint/team/user tables between cases).

---

## Diagrams

**Figure 1 — Workflow** and **Figure 2 — Schematic** (Mermaid, copy-paste ready): **[DIAGRAMS.md](./DIAGRAMS.md)**

## Related docs

- [FINAL_EVALUATION.md](./FINAL_EVALUATION.md) — Extended evaluation topics
- [MIGRATION_SEQUENCE.md](./MIGRATION_SEQUENCE.md) — Feature upgrade history
