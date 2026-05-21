require("dotenv").config();
const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const { createSessionMiddleware } = require("./config/session");

const { logger } = require("./middleware/logger");
const { errorHandler, notFound } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const sprintRoutes = require("./routes/sprintRoutes");
const issueRoutes = require("./routes/issueRoutes");
const teamRoutes = require("./routes/teamRoutes");
const viewRoutes = require("./routes/viewRoutes");

const app = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(logger);
app.use(express.json());
app.use(cookieParser());

app.use(createSessionMiddleware());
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
