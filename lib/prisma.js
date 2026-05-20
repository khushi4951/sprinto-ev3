/**
 * Prisma client for the Next.js app (if used).
 * Express API uses config/prisma.js (CommonJS) — same schema in prisma/schema.prisma.
 */
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
