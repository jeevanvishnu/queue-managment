import type { StaffRole } from "./types";

const DEFAULT_ROLE_ROUTES: Record<StaffRole, string> = {
  Admin: "/admin",
  Receptionist: "/reception",
  "Vitals Nurse": "/vitals",
  Doctor: "/doctor",
};

/**
 * Returns the default landing route for a given staff role.
 */
export function getDefaultRouteForRole(role: StaffRole): string {
  return DEFAULT_ROLE_ROUTES[role];
}

/**
 * Checks whether a staff role is permitted to access the given route path.
 */
export function isRouteAllowedForRole(pathname: string, role: StaffRole): boolean {
  if (role === "Admin") {
    return (
      pathname.startsWith("/admin") ||
      pathname.startsWith("/reception") ||
      pathname.startsWith("/vitals") ||
      pathname.startsWith("/doctor")
    );
  }

  if (role === "Receptionist") {
    return pathname.startsWith("/reception");
  }

  if (role === "Vitals Nurse") {
    return pathname.startsWith("/vitals");
  }

  if (role === "Doctor") {
    return pathname.startsWith("/doctor");
  }

  return false;
}
