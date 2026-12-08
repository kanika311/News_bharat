const Role = require("../models/Role");

const PRIVILEGE_CATALOG = [
  {
    key: "access_admin",
    label: "Admin Portal Access",
    labelHi: "एडमिन पोर्टल लॉगिन अधिकार",
    desc: "Allows logging into the Swar Media CMS Admin Console",
  },
  {
    key: "manage_articles",
    label: "Create & Edit Articles",
    labelHi: "खबरें लिखें व संपादित करें",
    desc: "Can draft and edit news stories",
  },
  {
    key: "publish_articles",
    label: "Publish & Approve News",
    labelHi: "खबरें पब्लिश व अप्रूव करें",
    desc: "Can publish articles directly and approve citizen reports",
  },
  {
    key: "manage_categories",
    label: "Categories, Tags & Ticker",
    labelHi: "श्रेणियां, टैग्स व ब्रेकिंग टिकर",
    desc: "Manage news categories, tags, and breaking news ticker",
  },
  {
    key: "manage_media",
    label: "Media, Videos & Galleries",
    labelHi: "फोटो, वीडियो व गैलरी प्रबंधन",
    desc: "Upload and manage images, videos, and photo galleries",
  },
  {
    key: "manage_epaper",
    label: "E-Paper Management",
    labelHi: "ई-पेपर / अखबार प्रबंधन",
    desc: "Upload and manage daily digital e-paper editions",
  },
  {
    key: "manage_live",
    label: "Live Broadcast & Live Blogs",
    labelHi: "लाइव ब्रॉडकास्ट व लाइव ब्लॉग्स",
    desc: "Manage live TV streams and live blog updates",
  },
  {
    key: "manage_comments",
    label: "Comments Moderation",
    labelHi: "टिप्पणियां मॉडरेशन",
    desc: "Approve, hide, or delete reader comments",
  },
  {
    key: "manage_ads",
    label: "Advertisements",
    labelHi: "विज्ञापन प्रबंधन",
    desc: "Manage ad banners and sponsored placements",
  },
  {
    key: "manage_users",
    label: "Users & Roles Management",
    labelHi: "यूज़र्स व रोल प्रबंधन",
    desc: "Create/edit users and manage custom roles & privileges",
  },
  {
    key: "manage_subscribers",
    label: "Newsletter Subscribers",
    labelHi: "न्यूज़लेटर सब्सक्राइबर्स",
    desc: "View and export newsletter subscriber lists",
  },
  {
    key: "manage_settings",
    label: "Site Settings & Static Pages",
    labelHi: "साइट सेटिंग्स व पेजेज",
    desc: "Update site settings, social links, and static pages",
  },
  {
    key: "view_activity",
    label: "Activity Logs",
    labelHi: "गतिविधि लॉग्स देखें",
    desc: "View audit trail and staff activity logs",
  },
];

const ALL_PRIVILEGE_KEYS = PRIVILEGE_CATALOG.map((p) => p.key);

const BUILT_IN_ROLES = [
  {
    slug: "reader",
    name: "Reader",
    nameHi: "पाठक (Reader - सामान्य यूज़र)",
    description: "Standard registered reader & citizen journalist submitter",
    isStaff: false,
    isSystem: true,
    color: "slate",
    privileges: [],
  },
  {
    slug: "reporter",
    name: "Reporter / Contributor",
    nameHi: "रिपोर्टर / कंट्रीब्यूटर (Reporter)",
    description: "Can submit and manage own articles, media, and live updates",
    isStaff: true,
    isSystem: true,
    color: "blue",
    privileges: ["access_admin", "manage_articles", "manage_media", "manage_live"],
  },
  {
    slug: "editor",
    name: "Editor",
    nameHi: "संपादक (Editor - खबरों की समीक्षा व प्रकाशन)",
    description: "Editorial head with publishing, content, and user management access",
    isStaff: true,
    isSystem: true,
    color: "purple",
    privileges: ALL_PRIVILEGE_KEYS,
  },
  {
    slug: "admin",
    name: "Admin",
    nameHi: "एडमिन (Admin - प्रबंधन अधिकार)",
    description: "Portal administrator with full management privileges",
    isStaff: true,
    isSystem: true,
    color: "rose",
    privileges: ["all", ...ALL_PRIVILEGE_KEYS],
  },
  {
    slug: "superadmin",
    name: "Super Admin",
    nameHi: "सुपर एडमिन (Super Admin - संपूर्ण सिस्टम अधिकार)",
    description: "Full unrestricted system control",
    isStaff: true,
    isSystem: true,
    color: "red",
    privileges: ["all", ...ALL_PRIVILEGE_KEYS],
  },
];

const BUILT_IN_MAP = BUILT_IN_ROLES.reduce((acc, r) => {
  acc[r.slug] = r;
  return acc;
}, {});

async function resolveUserRoleDetails(roleSlug) {
  const normalized = (roleSlug || "reader").toString().trim().toLowerCase();
  if (BUILT_IN_MAP[normalized]) {
    const b = BUILT_IN_MAP[normalized];
    return {
      privileges: b.privileges,
      roleInfo: {
        slug: b.slug,
        name: b.name,
        nameHi: b.nameHi,
        isStaff: b.isStaff,
        color: b.color,
        isSystem: true,
      },
    };
  }

  try {
    const customRole = await Role.findOne({ slug: normalized }).lean();
    if (customRole) {
      return {
        privileges: Array.isArray(customRole.privileges) ? customRole.privileges : [],
        roleInfo: {
          slug: customRole.slug,
          name: customRole.name,
          nameHi: customRole.nameHi || customRole.name,
          isStaff: customRole.isStaff !== false,
          color: customRole.color || "indigo",
          isSystem: false,
        },
      };
    }
  } catch (err) {
    console.warn("resolveUserRoleDetails lookup failed:", err.message);
  }

  return {
    privileges: [],
    roleInfo: {
      slug: normalized,
      name: normalized,
      nameHi: normalized,
      isStaff: false,
      color: "slate",
      isSystem: false,
    },
  };
}

module.exports = {
  PRIVILEGE_CATALOG,
  ALL_PRIVILEGE_KEYS,
  BUILT_IN_ROLES,
  BUILT_IN_MAP,
  resolveUserRoleDetails,
};
