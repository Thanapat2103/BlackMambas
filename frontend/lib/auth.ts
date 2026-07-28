"use client";

export type RoleName = "Boss" | "Miniboss" | "Leader" | "Member" | "Recruit";

export function getUserRole(): RoleName {
  if (typeof window === "undefined") return "Boss";
  try {
    const role = window.localStorage?.getItem("gang_role");
    return (role as RoleName) || "Boss";
  } catch (e) {
    return "Boss";
  }
}

export function isRoleAllowed(allowedRoles: RoleName[]): boolean {
  const currentRole = getUserRole();
  if (currentRole === "Boss") return true; // Boss has full access to everything
  return allowedRoles.includes(currentRole);
}
