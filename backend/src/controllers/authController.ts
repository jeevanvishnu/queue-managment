import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AUTH_COOKIE_NAME } from "../middlewares/authMiddleware.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import { getCurrentUser, loginUser } from "../service/authService.js";

const loginSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

/**
 * Authenticates a staff member and sets an HTTP-only JWT cookie.
 */
export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, "Validation failed", parsed.error.issues);
    }

    const result = await loginUser(parsed.data.email, parsed.data.password);

    const isProd = process.env.NODE_ENV === "production";
    res.cookie(AUTH_COOKIE_NAME, result.token, {
      httpOnly: true,
      sameSite: isProd ? "none" : "lax",
      secure: isProd,
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      success: true,
      data: {
        user: result.user,
        permissions: result.permissions,
        token: result.token,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Clears the HTTP-only authentication cookie.
 */
export function logout(_req: Request, res: Response): void {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
  });

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
}

/**
 * Returns the currently authenticated staff user and effective permissions.
 */
export async function me(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, "Authentication required");
    }

    const payload = await getCurrentUser(req.user.id);
    res.status(200).json({
      success: true,
      data: payload,
    });
  } catch (error) {
    next(error);
  }
}
