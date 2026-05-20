require("dotenv").config();
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@sprinto.local" },
    update: {},
    create: {
      email: "admin@sprinto.local",
      name: "Admin User",
      passwordHash,
      role: "admin",
    },
  });

  const sprint = await prisma.sprint.upsert({
    where: { id: "seed-sprint-active" },
    update: {},
    create: {
      id: "seed-sprint-active",
      name: "Sprint 1",
      goal: "Ship core board features",
      status: "active",
      startedAt: new Date(),
    },
  });

  await prisma.issue.upsert({
    where: { id: "seed-issue-1" },
    update: {},
    create: {
      id: "seed-issue-1",
      title: "Set up PostgreSQL with Prisma",
      description: "Replace MongoDB CRUD with Prisma models",
      status: "in_progress",
      sprintId: sprint.id,
      assigneeId: admin.id,
    },
  });

  await prisma.teamMember.upsert({
    where: { id: "seed-member-1" },
    update: {},
    create: {
      id: "seed-member-1",
      name: "Alex Chen",
      email: "alex@sprinto.local",
      role: "Developer",
    },
  });

  // eslint-disable-next-line no-console
  console.log("Seed complete:");
  // eslint-disable-next-line no-console
  console.log("  Login: admin@sprinto.local / password123");
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
