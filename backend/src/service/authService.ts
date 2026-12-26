import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { RolePermission } from "../models/rolePermissionModel.js";
import type { User, UserRole } from "../models/userModel.js";
import {
  findAllRolePermissions,
  findDoctorIdByLinkedUserId,
  findUserByEmail,
  findUserById,
  updateUserLastLogin,
} from "../repositories/authRepository.js";

export type SafeUser = Omit<User, "passwordHash"> & {
  linkedDoctorId?: string;
};

export interface EffectivePermission {
  id: string;
  capability: string;
  description: string;
  enabled: boolean;
}

export interface AuthPayload {
  user: SafeUser;
  permissions: EffectivePermission[];
}

export interface LoginResult extends AuthPayload {
  token: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(500, "JWT_SECRET environment variable is not set");
  }
  return secret;
}

async function buildSafeUser(user: User): Promise<SafeUser> {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  if (user.role !== "Doctor") {
    return safeUser;
  }

  const linkedDoctorId = await findDoctorIdByLinkedUserId(user.id);
  return linkedDoctorId ? { ...safeUser, linkedDoctorId } : safeUser;
}

/**
 * Evaluates whether a role is enabled for a given role_permissions row.
 */
export function isRoleEnabledForPermission(
  permission: RolePermission,
  role: UserRole,
): boolean {
  switch (role) {
    case "Admin":
      return permission.adminEnabled;
    case "Receptionist":
      return permission.receptionistEnabled;
    case "Vitals Nurse":
      return permission.vitalsNurseEnabled;
    case "Doctor":
      return permission.doctorEnabled;
  }
}

async function getEffectivePermissionsForRole(
  role: UserRole,
): Promise<EffectivePermission[]> {
  const allPermissions = await findAllRolePermissions();
  return allPermissions.map((perm) => ({
    id: perm.id,
    capability: perm.capability,
    description: perm.description,
    enabled: isRoleEnabledForPermission(perm, role),
  }));
}

/**
 * Authenticates a staff user by email and password, returning a signed JWT,
 * safe user profile, and effective role permissions.
 */
export async function loginUser(
  email: string,
  password: string,
): Promise<LoginResult> {
  const user = await findUserByEmail(email.trim().toLowerCase());
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(401, "Invalid email or password");
  }

  if (user.status === "Disabled") {
    throw new AppError(403, "Account is disabled");
  }

  await updateUserLastLogin(user.id);
  const refreshedUser = (await findUserById(user.id)) ?? user;

  const token = jwt.sign(
    { sub: refreshedUser.id, role: refreshedUser.role },
    getJwtSecret(),
    { expiresIn: "1d" },
  );

  const [permissions, safeUser] = await Promise.all([
    getEffectivePermissionsForRole(refreshedUser.role),
    buildSafeUser(refreshedUser),
  ]);

  return {
    token,
    user: safeUser,
    permissions,
  };
}

/**
 * Loads the currently authenticated user and their effective role permissions.
 */
export async function getCurrentUser(userId: string): Promise<AuthPayload> {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError(401, "Authentication required");
  }

  if (user.status === "Disabled") {
    throw new AppError(403, "Account is disabled");
  }

  const [permissions, safeUser] = await Promise.all([
    getEffectivePermissionsForRole(user.role),
    buildSafeUser(user),
  ]);

  return {
    user: safeUser,
    permissions,
  };
}
