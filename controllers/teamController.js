const { getTeam, addMember, updateMember, getTeamAnalytics } = require("../data/store");
const { uploadBuffer, isConfigured } = require("../config/cloudinary");

async function get(req, res, next) {
  try {
    const team = await getTeam();
    res.json({ team });
  } catch (err) {
    next(err);
  }
}

async function add(req, res, next) {
  try {
    const { name, email, role } = req.body || {};
    const member = await addMember({ name: String(name), email: email ? String(email) : "", role: role ? String(role) : "Member" });
    res.status(201).json({ member });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const memberId = req.params.id;
    const patch = req.body || {};
    const allowed = ["name", "email", "role"];
    const cleaned = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) cleaned[key] = patch[key];
    }

    const member = await updateMember(memberId, cleaned);
    if (!member) return res.status(404).json({ error: "NotFound", message: "Member not found" });
    res.json({ member });
  } catch (err) {
    next(err);
  }
}

async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "BadRequest", message: "No file uploaded. Use field name 'avatar'." });
    }
    if (!isConfigured()) {
      return res.status(503).json({
        error: "ServiceUnavailable",
        message: "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.",
      });
    }

    const memberId = req.params.id;
    const url = await uploadBuffer(req.file.buffer, "sprinto/avatars");
    const member = await updateMember(memberId, { avatarUrl: url });
    if (!member) return res.status(404).json({ error: "NotFound", message: "Member not found" });
    res.json({ member });
  } catch (err) {
    next(err);
  }
}

async function analytics(req, res, next) {
  try {
    const data = await getTeamAnalytics();
    res.json({ analytics: data });
  } catch (err) {
    next(err);
  }
}

module.exports = { get, add, update, uploadAvatar, analytics };
