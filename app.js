require("dotenv").config();
const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const MongoStore = require("connect-mongo");

const { logger } = require("./middleware/logger");
const { errorHandler, notFound } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const sprintRoutes = require("./routes/sprintRoutes");
const issueRoutes = require("./routes/issueRoutes");
const teamRoutes = require("./routes/teamRoutes");
const viewRoutes = require("./routes/viewRoutes");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(logger);
app.use(express.json());
app.use(cookieParser());

const sessionOptions = {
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

if (process.env.MONGODB_URI) {
  sessionOptions.store = MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    ttl: 24 * 60 * 60,
  });
}

app.use(session(sessionOptions));
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
  res.json({ ok: true, database: Boolean(process.env.DATABASE_URL) });
});

app.use("/api/auth", authRoutes);
app.use("/api/sprints", sprintRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/team", teamRoutes);
app.use("/", viewRoutes);

app.get(/^\/(?!api\/).*/, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
