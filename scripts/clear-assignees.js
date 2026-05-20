require("dotenv").config();
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const result = await prisma.issue.updateMany({ data: { assigneeId: null } });
  // eslint-disable-next-line no-console
  console.log(`Cleared assigneeId on ${result.count} issue(s)`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
