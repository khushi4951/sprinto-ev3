const mongoose = require("mongoose");
const { prisma } = require("./prisma");
const { getMongoSessionUri } = require("./session");

async function connectDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required (PostgreSQL for Prisma)");
  }

  await prisma.$connect();
  // eslint-disable-next-line no-console
  console.log("PostgreSQL connected (Prisma)");

  const mongoUri = getMongoSessionUri();
  const rawMongoUri = process.env.MONGODB_URI?.trim();

  if (rawMongoUri && !mongoUri) {
    // eslint-disable-next-line no-console
    console.warn(
      "MONGODB_URI points to localhost — skipped in production. Sessions use in-memory store. Remove MONGODB_URI on Render or use MongoDB Atlas."
    );
  }

  if (mongoUri) {
    try {
      mongoose.set("strictQuery", true);
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      // eslint-disable-next-line no-console
      console.log("MongoDB connected (session store)");
      return { prisma, mongoose };
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(
        "MongoDB session store unavailable — continuing with in-memory sessions:",
        err.message
      );
      return { prisma, mongoose: null };
    }
  }

  // eslint-disable-next-line no-console
  console.warn("Sessions use in-memory store (set MONGODB_URI to Atlas URI for persistent login)");
  return { prisma, mongoose: null };
}

module.exports = { connectDatabase };
