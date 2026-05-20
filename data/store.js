const { prisma } = require("../config/prisma");

function logWrite(operation, id) {
  // eslint-disable-next-line no-console
  console.log(`[prisma-write] ${operation}`, { id });
}

function formatUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    imageUrl: user.imageUrl,
    passwordHash: user.passwordHash,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function formatSprint(sprint) {
  if (!sprint) return null;
  return {
    id: sprint.id,
    name: sprint.name,
    goal: sprint.goal,
    status: sprint.status,
    startDate: sprint.startDate,
    endDate: sprint.endDate,
    startedAt: sprint.startedAt ? sprint.startedAt.toISOString() : null,
    completedAt: sprint.completedAt ? sprint.completedAt.toISOString() : null,
    createdAt: sprint.createdAt,
    updatedAt: sprint.updatedAt,
  };
}

function formatIssue(issue) {
  if (!issue) return null;
  return {
    id: issue.id,
    title: issue.title,
    description: issue.description,
    status: issue.status,
    sprintId: issue.sprintId,
    assigneeId: issue.assigneeId,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  };
}

function formatTeamMember(member) {
  if (!member) return null;
  return {
    id: member.id,
    name: member.name,
    email: member.email,
    role: member.role,
    avatarUrl: member.avatarUrl,
    createdAt: member.createdAt,
    updatedAt: member.updatedAt,
  };
}

// ---- Users
async function getUserByEmail(email) {
  const user = await prisma.user.findUnique({
    where: { email: String(email).toLowerCase() },
  });
  return formatUser(user);
}

async function getUserById(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return formatUser(user);
}

async function createUser({ email, passwordHash, name }) {
  const user = await prisma.user.create({
    data: {
      email: String(email).toLowerCase(),
      name: name || String(email).split("@")[0],
      passwordHash,
    },
  });
  logWrite("createUser", user.id);
  return formatUser(user);
}

// ---- Sprints
async function listSprints() {
  const sprints = await prisma.sprint.findMany({ orderBy: { createdAt: "desc" } });
  return sprints.map(formatSprint);
}

async function getSprintById(sprintId) {
  const sprint = await prisma.sprint.findUnique({ where: { id: sprintId } });
  return formatSprint(sprint);
}

async function createSprint({ name, goal, startDate, endDate }) {
  const sprint = await prisma.sprint.create({
    data: {
      name,
      goal: goal || "",
      startDate: startDate || null,
      endDate: endDate || null,
    },
  });
  logWrite("createSprint", sprint.id);
  return formatSprint(sprint);
}

async function updateSprint(sprintId, patch) {
  const data = { ...patch };
  if (data.startedAt) data.startedAt = new Date(data.startedAt);
  if (data.completedAt) data.completedAt = new Date(data.completedAt);

  try {
    const sprint = await prisma.sprint.update({
      where: { id: sprintId },
      data,
    });
    logWrite("updateSprint", sprint.id);
    return formatSprint(sprint);
  } catch (err) {
    if (err.code === "P2025") return null;
    throw err;
  }
}

async function getActiveSprint() {
  const sprint = await prisma.sprint.findFirst({
    where: { status: "active" },
    orderBy: { startedAt: "desc" },
  });
  return formatSprint(sprint);
}

// ---- Issues
async function listIssues(filters = {}) {
  const where = {};

  if (filters.sprintId !== undefined) {
    where.sprintId = filters.sprintId || null;
  }
  if (filters.notDone) {
    where.status = { not: "done" };
  }

  const issues = await prisma.issue.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
  return issues.map(formatIssue);
}

async function getIssueById(issueId) {
  const issue = await prisma.issue.findUnique({ where: { id: issueId } });
  return formatIssue(issue);
}

async function normalizeAssigneeId(assigneeId) {
  if (!assigneeId) return null;
  const member = await prisma.teamMember.findUnique({ where: { id: assigneeId } });
  if (!member) {
    const err = new Error("Assignee must be a team member");
    err.statusCode = 400;
    throw err;
  }
  return assigneeId;
}

async function createIssue({ title, description, sprintId, status, assigneeId }) {
  const issue = await prisma.issue.create({
    data: {
      title,
      description: description || "",
      sprintId: sprintId || null,
      status: status || "todo",
      assigneeId: await normalizeAssigneeId(assigneeId),
    },
  });
  logWrite("createIssue", issue.id);
  return formatIssue(issue);
}

async function updateIssue(issueId, patch) {
  const data = { ...patch };
  if (Object.prototype.hasOwnProperty.call(data, "sprintId") && data.sprintId === "") {
    data.sprintId = null;
  }
  if (Object.prototype.hasOwnProperty.call(data, "assigneeId")) {
    data.assigneeId = await normalizeAssigneeId(data.assigneeId || null);
  }

  try {
    const issue = await prisma.issue.update({
      where: { id: issueId },
      data,
    });
    logWrite("updateIssue", issue.id);
    return formatIssue(issue);
  } catch (err) {
    if (err.code === "P2025") return null;
    throw err;
  }
}

async function deleteIssue(issueId) {
  await prisma.issue.delete({ where: { id: issueId } });
  logWrite("deleteIssue", issueId);
}

// ---- Team
async function getTeam() {
  const members = await prisma.teamMember.findMany({ orderBy: { createdAt: "desc" } });
  return { members: members.map(formatTeamMember) };
}

async function addMember({ name, email, role }) {
  const member = await prisma.teamMember.create({
    data: {
      name,
      email: email || "",
      role: role || "Member",
    },
  });
  logWrite("addMember", member.id);
  return formatTeamMember(member);
}

async function updateMember(memberId, patch) {
  try {
    const member = await prisma.teamMember.update({
      where: { id: memberId },
      data: patch,
    });
    logWrite("updateMember", member.id);
    return formatTeamMember(member);
  } catch (err) {
    if (err.code === "P2025") return null;
    throw err;
  }
}

async function getTeamAnalytics() {
  const groups = await prisma.teamMember.groupBy({
    by: ["role"],
    _count: { _all: true },
  });
  return {
    enabled: true,
    summary: groups.map((g) => ({ role: g.role, count: g._count._all })),
  };
}

module.exports = {
  getUserByEmail,
  getUserById,
  createUser,
  listSprints,
  getSprintById,
  createSprint,
  updateSprint,
  getActiveSprint,
  listIssues,
  getIssueById,
  createIssue,
  updateIssue,
  deleteIssue,
  getTeam,
  addMember,
  updateMember,
  getTeamAnalytics,
};
