export const ROLE_COLOR_CLASSES = {
  red: "bg-red-100 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800",
  rose: "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800",
  purple: "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-400 dark:border-purple-800",
  blue: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800",
  indigo: "bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-400 dark:border-indigo-800",
  emerald: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800",
  amber: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800",
  slate: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

export function getRoleBadgeColorClasses(userOrRole) {
  if (!userOrRole) return ROLE_COLOR_CLASSES.slate;
  const color = typeof userOrRole === "object" ? userOrRole.roleInfo?.color : null;
  if (color && ROLE_COLOR_CLASSES[color]) {
    return ROLE_COLOR_CLASSES[color];
  }
  const role =
    typeof userOrRole === "string"
      ? userOrRole.trim().toLowerCase()
      : (userOrRole.role || "").trim().toLowerCase();
  switch (role) {
    case "superadmin":
      return ROLE_COLOR_CLASSES.red;
    case "admin":
      return ROLE_COLOR_CLASSES.rose;
    case "editor":
      return ROLE_COLOR_CLASSES.purple;
    case "reporter":
      return ROLE_COLOR_CLASSES.blue;
    case "reader":
    case "":
      return ROLE_COLOR_CLASSES.slate;
    default:
      return ROLE_COLOR_CLASSES.indigo;
  }
}

export function getRoleDesignationLabel(userOrRole, lang = "hi") {
  if (!userOrRole) return "";

  if (typeof userOrRole === "object") {
    if (userOrRole.roleInfo) {
      return lang === "hi"
        ? userOrRole.roleInfo.nameHi || userOrRole.roleInfo.name
        : userOrRole.roleInfo.name || userOrRole.roleInfo.nameHi;
    }
  }

  const role =
    typeof userOrRole === "string"
      ? userOrRole.trim().toLowerCase()
      : (userOrRole.role || "").trim().toLowerCase();

  switch (role) {
    case "superadmin":
      return lang === "hi" ? "सुपर एडमिन" : "Super Admin";
    case "admin":
      return lang === "hi" ? "एडमिन" : "Admin";
    case "editor":
      return lang === "hi" ? "संपादक" : "Editor";
    case "reporter":
      return lang === "hi" ? "रिपोर्टर / कंट्रीब्यूटर" : "Reporter";
    case "reader":
      return lang === "hi" ? "पाठक" : "Reader";
    case "":
      return "";
    default:
      return role
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}
