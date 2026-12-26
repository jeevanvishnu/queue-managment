import type { EffectivePermission, StaffRole } from "./types";

const DEFAULT_ROLE_ROUTES: Record<StaffRole, string> = {
  Admin: "/admin",
  Receptionist: "/reception",
  "Vitals Nurse": "/vitals",
  Doctor: "/doctor",
};

export const PERMISSION_IDS = {
  DASHBOARD: "perm-1",
  RECEPTION: "perm-2",
  VITALS: "perm-3",
  DOCTOR: "perm-4",
  STAFF_AND_ROLES: "perm-5",
  KIOSK_AND_TV: "perm-6",
} as const;

export const DASHBOARD_PERMISSION_ID = PERMISSION_IDS.DASHBOARD;

/**
 * Returns true if the role (or its effective permissions) grants a capability.
 */
export function hasPermission(
  permissions: EffectivePermission[],
  capabilityId: string,
  role?: StaffRole,
): boolean {
  if (role === "Admin") {
    return true;
  }

  return permissions.some((perm) => perm.id === capabilityId && perm.enabled);
}

/**
 * Returns the default landing route for a given staff role.
 */
export function getDefaultRouteForRole(role: StaffRole): string {
  return DEFAULT_ROLE_ROUTES[role];
}

interface RouteRule {
  match: (pathname: string) => boolean;
  permissionId: string;
  defaultRole?: StaffRole;
}

const ROUTE_RULES: RouteRule[] = [
  {
    match: (p) => p === "/admin" || p === "/admin/",
    permissionId: PERMISSION_IDS.DASHBOARD,
  },
  {
    match: (p) => p.startsWith("/reception"),
    permissionId: PERMISSION_IDS.RECEPTION,
    defaultRole: "Receptionist",
  },
  {
    match: (p) => p.startsWith("/vitals"),
    permissionId: PERMISSION_IDS.VITALS,
    defaultRole: "Vitals Nurse",
  },
  {
    match: (p) => p.startsWith("/doctor"),
    permissionId: PERMISSION_IDS.DOCTOR,
    defaultRole: "Doctor",
  },
  {
    match: (p) =>
      p.startsWith("/admin/roles") ||
      p.startsWith("/admin/users") ||
      p.startsWith("/admin/doctors") ||
      p.startsWith("/admin/patients"),
    permissionId: PERMISSION_IDS.STAFF_AND_ROLES,
  },
  {
    match: (p) => p.startsWith("/admin/kiosk"),
    permissionId: PERMISSION_IDS.KIOSK_AND_TV,
  },
];

/**
 * Checks whether a staff role (with effective permissions) is permitted to access the given route path.
 */
export function isRouteAllowedForRole(
  pathname: string,
  role: StaffRole,
  permissions: EffectivePermission[] = [],
): boolean {
  if (role === "Admin") {
    return (
      pathname.startsWith("/admin") ||
      pathname.startsWith("/reception") ||
      pathname.startsWith("/vitals") ||
      pathname.startsWith("/doctor")
    );
  }

  const matchedRule = ROUTE_RULES.find((rule) => rule.match(pathname));
  if (!matchedRule) {
    return false;
  }

  if (permissions.length === 0 && matchedRule.defaultRole === role) {
    return true;
  }

  return hasPermission(permissions, matchedRule.permissionId, role);
}
