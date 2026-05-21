const MongoStore = require("connect-mongo");

/**
 * Mongo is only used for express-session persistence.
 * Returns null when URI is missing or points at localhost in production (Render has no local Mongo).
 */
function getMongoSessionUri() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;

  const isLocalhost = /mongodb(\+srv)?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(uri);
  if (process.env.NODE_ENV === "production" && isLocalhost) {
    return null;
  }

  return uri;
}

function createSessionMiddleware() {
  const session = require("express-session");

  const options = {
    secret: process.env.SESSION_SECRET || "sprinto-session-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
      secure: process.env.NODE_ENV === "production",
    },
  };

  const mongoUri = getMongoSessionUri();
  if (mongoUri) {
    options.store = MongoStore.create({
      mongoUrl: mongoUri,
      ttl: 24 * 60 * 60,
    });
  }

  return session(options);
}

module.exports = { getMongoSessionUri, createSessionMiddleware };
