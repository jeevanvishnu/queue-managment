"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AuthGuard } from "./AuthGuard";
import { AvatarBadge } from "./ui/AvatarBadge";
import { isRouteAllowedForRole } from "@/lib/authRoutes";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { logoutUser } from "@/lib/store/slices/authSlice";
import { addToast } from "@/lib/store/slices/toastSlice";
import { formatUserName } from "@/lib/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const PORTAL_NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    ),
  },
  {
    label: "Reception",
    href: "/reception",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" />
        <path d="M9 14l2 2 4-4" />
      </svg>
    ),
  },
  {
    label: "Vital Signs",
    href: "/vitals",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
      </svg>
    ),
  },
  {
    label: "Doctor",
    href: "/doctor",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
        <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
        <circle cx="20" cy="10" r="2" />
      </svg>
    ),
  },
  {
    label: "Role Management",
    href: "/admin/roles",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    label: "Doctors",
    href: "/admin/doctors",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    ),
  },
  {
    label: "Display Management",
    href: "/admin/kiosk",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8" />
        <path d="M12 17v4" />
      </svg>
    ),
  },
  {
    label: "Patient Details",
    href: "/admin/patients",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
];

interface PortalSidebarShellProps {
  title: string;
  subtitle?: string;
  consoleLabel?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shared authenticated portal layout with permission-aware left sidebar navigation.
 */
export function PortalSidebarShell({
  title,
  subtitle,
  consoleLabel,
  actions,
  children,
}: PortalSidebarShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  async function handleSignOut() {
    await dispatch(logoutUser());
    dispatch(
      addToast({
        variant: "info",
        message: "You have been signed out.",
      }),
    );
    router.replace("/login");
  }

  const displayName = user ? formatUserName(user) : "Clinic Staff";
  const displayRole = user?.role ?? "Staff";
  const sidebarSubtitle =
    consoleLabel ?? (user?.role === "Admin" ? "Admin Console" : `${displayRole} Portal`);

  const visibleNavItems = user
    ? PORTAL_NAV_ITEMS.filter((item) =>
        isRouteAllowedForRole(item.href, user.role, permissions),
      )
    : [];

  function isNavItemActive(href: string): boolean {
    if (href === "/admin") {
      return pathname === "/admin" || pathname === "/admin/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <AuthGuard>
      <div className="min-h-screen flex bg-[#F7F7F8]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-[240px] lg:flex-col lg:fixed lg:inset-y-0 bg-white px-4 py-6 print:hidden">
          <div className="flex flex-col gap-1 px-2 mb-8">
            <Image
              src="/Starcare_Logo.png"
              alt="Starcare Medical Centre"
              width={150}
              height={64}
              className="h-11 w-auto object-contain object-left"
              priority
            />
            <div className="text-[11px] font-medium text-[#71717A] pl-0.5">
              {sidebarSubtitle}
            </div>
          </div>

          <nav className="flex-1 flex flex-col gap-1 overflow-y-auto" aria-label="Portal Navigation">
            {visibleNavItems.map((item) => {
              const isActive = isNavItemActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] font-medium tactile-press ${
                    isActive
                      ? "bg-[#FDF2F6] text-[#DB2C66]"
                      : "text-[#52525B] hover:bg-[#F1F1F4] hover:text-[#141418]"
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-3 min-w-0">
              <AvatarBadge name={displayName} tone="primary" />
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[#141418] truncate">
                  {displayName}
                </div>
                <div className="text-[12px] text-[#71717A] truncate">{displayRole}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="px-2.5 py-1.5 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[11px] font-medium text-[#52525B] tactile-press shrink-0"
            >
              Sign out
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-40 lg:hidden bg-[#141418]/25 print:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <aside
              className="w-[260px] h-full bg-white p-5 flex flex-col floating-elevation"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <Image
                  src="/Starcare_Logo.png"
                  alt="Starcare Medical Centre"
                  width={130}
                  height={56}
                  className="h-9 w-auto object-contain object-left"
                />
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="w-8 h-8 rounded-lg bg-[#F1F1F4] text-[#52525B] flex items-center justify-center text-sm"
                  aria-label="Close navigation"
                >
                  ✕
                </button>
              </div>
              <nav className="flex-1 flex flex-col gap-1 overflow-y-auto">
                {visibleNavItems.map((item) => {
                  const isActive = isNavItemActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileNavOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] font-medium ${
                        isActive
                          ? "bg-[#FDF2F6] text-[#DB2C66]"
                          : "text-[#52525B] hover:bg-[#F1F1F4]"
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#141418] truncate">
                    {displayName}
                  </div>
                  <div className="text-[12px] text-[#71717A] truncate">{displayRole}</div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[11px] font-medium text-[#52525B] shrink-0"
                >
                  Sign out
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 lg:pl-[240px] flex flex-col min-w-0 print:pl-0">
          <main className="w-full max-w-[1440px] mx-auto p-4 lg:p-6 flex-1">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 print:hidden">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  className="lg:hidden w-9 h-9 rounded-lg bg-white text-[#141418] flex items-center justify-center tactile-press"
                  aria-label="Open navigation"
                >
                  ☰
                </button>
                <div>
                  <h1 className="text-[20px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-[13px] text-[#71717A] mt-0.5">{subtitle}</p>
                  )}
                </div>
              </div>
              {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
            </header>

            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
