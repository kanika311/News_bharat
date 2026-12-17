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
