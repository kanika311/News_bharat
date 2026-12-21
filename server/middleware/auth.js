const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { resolveUserRoleDetails, ALL_PRIVILEGE_KEYS } = require("../utils/rolePrivileges");

const JWT_SECRET = process.env.JWT_SECRET || "bharat_varta_super_secure_jwt_secret_key_2026_x99";

// Map API base paths to privilege keys for custom roles
function getRequiredPrivilegesForRequest(req) {
  const path = (req.baseUrl || req.originalUrl || "").toLowerCase();
  if (path.includes("/articles")) return ["manage_articles", "publish_articles"];
  if (path.includes("/categories") || path.includes("/tags") || path.includes("/ticker")) return ["manage_categories"];
  if (path.includes("/ads")) return ["manage_ads"];
  if (path.includes("/epaper")) return ["manage_epaper"];
  if (path.includes("/galleries") || path.includes("/videos") || path.includes("/media")) return ["manage_media"];
  if (path.includes("/live-blogs") || path.includes("/live-stream")) return ["manage_live"];
  if (path.includes("/comments")) return ["manage_comments"];
  if (path.includes("/users") || path.includes("/roles")) return ["manage_users"];
  if (path.includes("/subscribers")) return ["manage_subscribers", "manage_users"];
  if (path.includes("/settings") || path.includes("/pages")) return ["manage_settings"];
  if (path.includes("/activity")) return ["view_activity", "access_admin"];
  return ["access_admin"];
}

/**
 * Authentication middleware: verifies JWT token from cookies or Authorization header
 */
async function requireAuth(req, res, next) {
  try {
    let token = null;

    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "Authentication required. Please log in." });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password").lean();

    if (!user) {
      return res.status(401).json({ success: false, message: "User account no longer exists." });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: "Your account is deactivated. Contact Administrator." });
    }

    const { privileges: rolePrivs, roleInfo } = await resolveUserRoleDetails(user.role);
    const isSuperAdmin = Boolean(user.isSuperAdmin || user.role === "superadmin");
    const isAdmin = Boolean(isSuperAdmin || user.isAdmin || user.role === "admin");
    let effectivePrivileges = rolePrivs;
    if (isSuperAdmin) {
      effectivePrivileges = ["all", ...ALL_PRIVILEGE_KEYS];
    } else if (isAdmin) {
      effectivePrivileges =
        Array.isArray(user.adminPermissions) && user.adminPermissions.length > 0
          ? user.adminPermissions
          : ALL_PRIVILEGE_KEYS;
    }

    req.user = {
      ...user,
      isAdmin,
      isSuperAdmin,
      adminPermissions: Array.isArray(user.adminPermissions) ? user.adminPermissions : [],
      privileges: effectivePrivileges,
      roleInfo,
    };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid or expired session. Please log in again." });
  }
}

/**
 * Role-based & privilege-based access control middleware
 * e.g. checkRole(['superadmin', 'editor'])
 */
function checkRole(allowedRoles = [], requiredPrivilege = null) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    // Superadmin always has full access
    if (req.user.isSuperAdmin || req.user.role === "superadmin") {
      return next();
    }

    // Legacy admin without granular adminPermissions has full access
    const userPrivs = Array.isArray(req.user.privileges) ? req.user.privileges : [];
    if (userPrivs.includes("all")) {
      return next();
    }

    if (allowedRoles.includes(req.user.role) && !req.user.isAdmin) {
      return next();
    }

    // Check granular admin permissions / custom role privileges
    if (requiredPrivilege && userPrivs.includes(requiredPrivilege)) {
      return next();
    }

    const inferredPrivs = getRequiredPrivilegesForRequest(req);
    if (inferredPrivs.some((p) => userPrivs.includes(p))) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Forbidden: Access restricted to roles [${allowedRoles.join(", ")}]. Your role: ${req.user.role}`,
    });
  };
}

module.exports = {
  requireAuth,
  checkRole,
  JWT_SECRET,
};
