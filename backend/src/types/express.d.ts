import type { UserRole } from "../models/userModel.js";

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  assignedStation?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
