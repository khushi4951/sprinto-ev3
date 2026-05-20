require("dotenv").config();

if (process.env.DATABASE_URL_TEST) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
}

const { prisma } = require("../config/prisma");

beforeAll(async () => {
  if (!process.env.DATABASE_URL) {
    return;
  }
  await prisma.$connect();
});

beforeEach(async () => {
  if (!process.env.DATABASE_URL) return;
  await prisma.issue.deleteMany();
  await prisma.sprint.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  if (!process.env.DATABASE_URL) return;
  await prisma.$disconnect();
});
