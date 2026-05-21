require("dotenv").config();
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  // Fresh demo dataset (safe to re-run)
  await prisma.issue.deleteMany();
  await prisma.sprint.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.user.deleteMany();

  const [admin, manager, demo] = await Promise.all([
    prisma.user.create({
      data: {
        email: "admin@sprinto.local",
        name: "Admin User",
        passwordHash,
        role: "admin",
      },
    }),
    prisma.user.create({
      data: {
        email: "manager@sprinto.local",
        name: "Morgan Taylor",
        passwordHash,
        role: "manager",
      },
    }),
    prisma.user.create({
      data: {
        email: "demo@sprinto.local",
        name: "Demo Presenter",
        passwordHash,
        role: "member",
      },
    }),
  ]);

  const [alex, priya, jordan, sam] = await Promise.all([
    prisma.teamMember.create({
      data: {
        id: "demo-member-alex",
        name: "Alex Chen",
        email: "alex@sprinto.local",
        role: "Developer",
      },
    }),
    prisma.teamMember.create({
      data: {
        id: "demo-member-priya",
        name: "Priya Sharma",
        email: "priya@sprinto.local",
        role: "QA Engineer",
      },
    }),
    prisma.teamMember.create({
      data: {
        id: "demo-member-jordan",
        name: "Jordan Lee",
        email: "jordan@sprinto.local",
        role: "Product Designer",
      },
    }),
    prisma.teamMember.create({
      data: {
        id: "demo-member-sam",
        name: "Sam Rivera",
        email: "sam@sprinto.local",
        role: "Tech Lead",
      },
    }),
  ]);

  const sprintCompleted = await prisma.sprint.create({
    data: {
      id: "demo-sprint-3",
      name: "Sprint 3 — Auth & API",
      goal: "JWT auth, REST APIs, and session middleware",
      status: "completed",
      startDate: "2026-04-01",
      endDate: "2026-04-14",
      startedAt: new Date("2026-04-01"),
      completedAt: new Date("2026-04-14"),
    },
  });

  const sprintActive = await prisma.sprint.create({
    data: {
      id: "demo-sprint-4",
      name: "Sprint 4 — Release Polish",
      goal: "Kanban UX, Prisma PostgreSQL, mobile-ready UI for demo",
      status: "active",
      startDate: "2026-05-01",
      endDate: "2026-05-20",
      startedAt: new Date("2026-05-01"),
    },
  });

  const sprintPlanned = await prisma.sprint.create({
    data: {
      id: "demo-sprint-5",
      name: "Sprint 5 — Mobile & Analytics",
      goal: "Responsive layouts, team analytics, Cloudinary uploads",
      status: "planned",
      startDate: "2026-05-21",
      endDate: "2026-06-04",
    },
  });

  const activeIssues = [
    {
      title: "Implement drag-and-drop on board",
      description: "Move cards between Todo, In Progress, and Done columns.",
      status: "in_progress",
      assigneeId: alex.id,
    },
    {
      title: "Wire Prisma to PostgreSQL",
      description: "Replace file/Mongo storage with Prisma CRUD for final evaluation.",
      status: "in_progress",
      assigneeId: sam.id,
    },
    {
      title: "Add demo seed script",
      description: "Populate users, sprints, issues, and team for presentation.",
      status: "done",
      assigneeId: priya.id,
    },
    {
      title: "Mobile-responsive sidebar",
      description: "Collapsible nav, overlay backdrop, touch-friendly kanban scroll.",
      status: "todo",
      assigneeId: jordan.id,
    },
    {
      title: "Team analytics endpoint",
      description: "Group team roles with Prisma groupBy for dashboard metrics.",
      status: "todo",
      assigneeId: alex.id,
    },
    {
      title: "Cloudinary avatar upload",
      description: "Multer memory storage → Cloudinary → save avatarUrl on TeamMember.",
      status: "in_progress",
      assigneeId: priya.id,
    },
  ];

  for (const issue of activeIssues) {
    await prisma.issue.create({
      data: { ...issue, sprintId: sprintActive.id },
    });
  }

  await prisma.issue.createMany({
    data: [
      {
        title: "Deploy to Render",
        description: "Production DATABASE_URL, skip localhost Mongo, health check.",
        status: "done",
        sprintId: sprintCompleted.id,
        assigneeId: sam.id,
      },
      {
        title: "Sign-up and login flows",
        description: "bcrypt passwords, JWT cookie, session middleware.",
        status: "done",
        sprintId: sprintCompleted.id,
        assigneeId: alex.id,
      },
      {
        title: "Backlog grouping by sprint",
        description: "Collapsible sections per sprint in backlog view.",
        status: "done",
        sprintId: sprintCompleted.id,
        assigneeId: jordan.id,
      },
      {
        title: "Set up unit tests",
        description: "Jest + Supertest for issues API.",
        status: "todo",
        sprintId: null,
        assigneeId: priya.id,
      },
      {
        title: "Document API in README",
        description: "List auth, sprint, issue, and team endpoints.",
        status: "todo",
        sprintId: null,
        assigneeId: null,
      },
      {
        title: "Sprint retrospective notes",
        description: "Capture learnings after Sprint 5 planning.",
        status: "todo",
        sprintId: sprintPlanned.id,
        assigneeId: sam.id,
      },
    ],
  });

  // eslint-disable-next-line no-console
  console.log("\n✅ Demo data seeded successfully\n");
  // eslint-disable-next-line no-console
  console.log("  Accounts (password for all: password123):");
  // eslint-disable-next-line no-console
  console.log(`    • ${admin.email} (${admin.role})`);
  // eslint-disable-next-line no-console
  console.log(`    • ${manager.email} (${manager.role})`);
  // eslint-disable-next-line no-console
  console.log(`    • ${demo.email} (${demo.role})`);
  // eslint-disable-next-line no-console
  console.log(`\n  Active sprint: ${sprintActive.name}`);
  // eslint-disable-next-line no-console
  console.log(`  Team members: ${[alex, priya, jordan, sam].map((m) => m.name).join(", ")}\n`);
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
