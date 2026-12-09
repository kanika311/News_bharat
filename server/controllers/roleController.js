const Role = require("../models/Role");
const User = require("../models/User");
const { logActivity } = require("../utils/activity");
const {
  PRIVILEGE_CATALOG,
  BUILT_IN_ROLES,
  BUILT_IN_MAP,
} = require("../utils/rolePrivileges");

function makeRoleSlug(input) {
  const ascii = (input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  if (ascii && ascii.length >= 2) return ascii;
  return `custom-role-${Date.now().toString(36)}`;
}

// GET /api/roles/public (unauthenticated list for registration position picker)
exports.getPublicRoles = async (req, res) => {
  try {
    const customRoles = await Role.find()
      .sort("createdAt")
      .select("name nameHi slug description isStaff color")
      .lean();
    const publicBuiltIn = BUILT_IN_ROLES.filter(
      (r) => r.slug !== "superadmin" && r.slug !== "admin"
    ).map(({ slug, name, nameHi, description, isStaff }) => ({
      slug,
      name,
      nameHi,
      description,
      isStaff,
    }));
    return res.json({
      success: true,
      roles: customRoles,
      builtInRoles: publicBuiltIn,
    });
  } catch (err) {
    console.error("getPublicRoles error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/roles
exports.getRoles = async (req, res) => {
  try {
    const customRoles = await Role.find().sort("createdAt").lean();
    return res.json({
      success: true,
      roles: customRoles,
      builtInRoles: BUILT_IN_ROLES,
      privilegeCatalog: PRIVILEGE_CATALOG,
    });
  } catch (err) {
    console.error("getRoles error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/roles
exports.createRole = async (req, res) => {
  try {
    const { name, nameHi, slug, description, privileges, isStaff, color } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Role name is required (रोल का नाम आवश्यक है).",
      });
    }

    let finalSlug = makeRoleSlug(slug || name);

    if (BUILT_IN_MAP[finalSlug]) {
      finalSlug = `${finalSlug}-custom`;
    }

    const existing = await Role.findOne({ slug: finalSlug });
    if (existing) {
      finalSlug = `${finalSlug}-${Date.now().toString(36).slice(-4)}`;
    }

    const cleanPrivileges = Array.isArray(privileges)
      ? Array.from(new Set(privileges.map((p) => String(p).trim()).filter(Boolean)))
      : [];

    const roleDoc = await Role.create({
      name: name.trim(),
      nameHi: (nameHi || name).trim(),
      slug: finalSlug,
      description: (description || "").trim(),
      privileges: cleanPrivileges,
      isStaff: isStaff !== false,
      color: color || "indigo",
    });

    await logActivity(
      req,
      "CREATE_ROLE",
      "role",
      `Created custom role: ${roleDoc.name} (${roleDoc.slug}) with ${cleanPrivileges.length} privileges`
    ).catch(() => {});

    return res.status(201).json({
      success: true,
      role: roleDoc,
      message: "नया रोल व अधिकार सफलतापूर्वक बनाया गया!",
    });
  } catch (err) {
    console.error("createRole error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/roles/:id
exports.updateRole = async (req, res) => {
  try {
    const roleDoc = await Role.findById(req.params.id);
    if (!roleDoc) {
      return res.status(404).json({ success: false, message: "Role not found" });
    }

    const { name, nameHi, description, privileges, isStaff, color } = req.body;
    if (name !== undefined && name.trim()) roleDoc.name = name.trim();
    if (nameHi !== undefined) roleDoc.nameHi = nameHi.trim();
    if (description !== undefined) roleDoc.description = description.trim();
    if (Array.isArray(privileges)) {
      roleDoc.privileges = Array.from(new Set(privileges.map((p) => String(p).trim()).filter(Boolean)));
    }
    if (isStaff !== undefined) roleDoc.isStaff = Boolean(isStaff);
    if (color !== undefined) roleDoc.color = color;

    await roleDoc.save();

    await logActivity(
      req,
      "UPDATE_ROLE",
      "role",
      `Updated custom role: ${roleDoc.name} (${roleDoc.slug})`
    ).catch(() => {});

    return res.json({
      success: true,
      role: roleDoc,
      message: "रोल व अधिकार अपडेट हो गए!",
    });
  } catch (err) {
    console.error("updateRole error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/roles/:id
exports.deleteRole = async (req, res) => {
  try {
    const roleDoc = await Role.findById(req.params.id);
    if (!roleDoc) {
      return res.status(404).json({ success: false, message: "Role not found" });
    }

    const assignedCount = await User.countDocuments({ role: roleDoc.slug });
    if (assignedCount > 0) {
      // Reassign users safely to reader before removing role, or return clear message
      await User.updateMany({ role: roleDoc.slug }, { $set: { role: "reader" } });
    }

    await Role.findByIdAndDelete(req.params.id);

    await logActivity(
      req,
      "DELETE_ROLE",
      "role",
      `Deleted custom role: ${roleDoc.name} (${roleDoc.slug})`
    ).catch(() => {});

    return res.json({
      success: true,
      message:
        assignedCount > 0
          ? `रोल हटाया गया (${assignedCount} यूज़र्स को पाठक भूमिका में स्थानांतरित किया गया)।`
          : "कस्टम रोल सफलतापूर्वक हटाया गया।",
    });
  } catch (err) {
    console.error("deleteRole error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
