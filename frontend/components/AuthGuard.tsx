"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { setUnauthorizedHandler } from "@/lib/apiClient";
import { getDefaultRouteForRole, isRouteAllowedForRole } from "@/lib/authRoutes";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { clearSession, fetchAuthMe } from "@/lib/store/slices/authSlice";
import { RealtimeBridge } from "./RealtimeBridge";

interface AuthGuardProps {
  children: ReactNode;
}

/**
 * Hydrates the staff session and enforces role-based route access.
 */
export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { user, initialized } = useAppSelector((state) => state.auth);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      dispatch(clearSession());
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [dispatch]);

  useEffect(() => {
    if (!initialized) {
      void dispatch(fetchAuthMe());
    }
  }, [dispatch, initialized]);

  useEffect(() => {
    if (!initialized) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!isRouteAllowedForRole(pathname, user.role)) {
      router.replace(getDefaultRouteForRole(user.role));
    }
  }, [initialized, pathname, router, user]);

  if (!initialized || !user || !isRouteAllowedForRole(pathname, user.role)) {
    return (
      <div className="min-h-screen bg-[#F7F7F8] flex items-center justify-center p-4">
        <div className="text-[13px] font-medium text-[#71717A]">
          Verifying session...
        </div>
      </div>
    );
  }

  return (
    <>
      <RealtimeBridge />
      {children}
    </>
  );
}
