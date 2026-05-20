const { listIssues, createIssue, getIssueById, updateIssue, deleteIssue, getActiveSprint } = require("../data/store");

async function getAll(req, res, next) {
  try {
    const { sprintId } = req.query || {};
    const issues = await listIssues({ sprintId });
    res.json({ issues });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { title, description, sprintId, status, assigneeId } = req.body || {};
    const issue = await createIssue({
      title: String(title),
      description: description ? String(description) : "",
      sprintId: sprintId || null,
      status: status || "todo",
      assigneeId: assigneeId || null,
    });
    res.status(201).json({ issue });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const issueId = req.params.id;
    const existing = await getIssueById(issueId);
    if (!existing) return res.status(404).json({ error: "NotFound", message: "Issue not found" });

    const patch = req.body || {};
    const allowed = ["title", "description", "status", "sprintId", "assigneeId"];
    const cleaned = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) cleaned[key] = patch[key];
    }

    const updated = await updateIssue(issueId, cleaned);
    res.json({ issue: updated });
  } catch (err) {
    next(err);
  }
}

async function move(req, res, next) {
  try {
    const issueId = req.params.id;
    const { status } = req.body || {};
    const existing = await getIssueById(issueId);
    if (!existing) return res.status(404).json({ error: "NotFound", message: "Issue not found" });

    const normalized = String(status);
    if (!["todo", "in_progress", "done"].includes(normalized)) {
      return res.status(400).json({ error: "BadRequest", message: "Invalid status" });
    }

    // If moving on a board, make sure the issue belongs to active sprint or gets assigned to active.
    const active = await getActiveSprint();
    const updated = await updateIssue(issueId, { status: normalized, sprintId: existing.sprintId || (active ? active.id : null) });
    req.app.get("io").emit("issueMoved", {
      issueId,
      status: normalized,
      sprintId: updated.sprintId || null,
    });
    res.json({ issue: updated });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const issueId = req.params.id;
    const existing = await getIssueById(issueId);
    if (!existing) return res.status(404).json({ error: "NotFound", message: "Issue not found" });
    await deleteIssue(issueId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, create, update, move, remove };

