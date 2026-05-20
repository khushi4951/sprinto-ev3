const mongoose = require("mongoose");
const { prisma } = require("./prisma");

async function connectDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required (PostgreSQL for Prisma)");
  }

  await prisma.$connect();
  // eslint-disable-next-line no-console
  console.log("PostgreSQL connected (Prisma)");

  const mongoUri = process.env.MONGODB_URI;
  if (mongoUri) {
    mongoose.set("strictQuery", true);
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    // eslint-disable-next-line no-console
    console.log("MongoDB connected (session store)");
    return { prisma, mongoose };
  }

  // eslint-disable-next-line no-console
  console.warn("MONGODB_URI not set — sessions use in-memory store (fine for local dev)");
  return { prisma, mongoose: null };
}

module.exports = { connectDatabase };
