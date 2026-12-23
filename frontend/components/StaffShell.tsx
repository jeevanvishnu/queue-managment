"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AuthGuard } from "./AuthGuard";
import { isRouteAllowedForRole } from "@/lib/authRoutes";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { logoutUser } from "@/lib/store/slices/authSlice";
import { addToast } from "@/lib/store/slices/toastSlice";

interface StaffShellProps {
  title: string;
  subtitle: string;
  roleLabel: string;
  children: React.ReactNode;
}

const STATION_LINKS = [
  { label: "Reception", href: "/reception" },
  { label: "Vital Signs", href: "/vitals" },
  { label: "Doctor", href: "/doctor" },
  { label: "Admin", href: "/admin" },
];

export function StaffShell({
  title,
  subtitle,
  roleLabel,
  children,
}: StaffShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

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

  const visibleLinks = user
    ? STATION_LINKS.filter((item) => isRouteAllowedForRole(item.href, user.role))
    : [];

  return (
    <AuthGuard>
      <div className="min-h-screen bg-[#F7F7F8] flex flex-col">
      <header className="bg-white border-b border-[#E4E4E7]/70 print:hidden">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="shrink-0">
              <Image
                src="/logo.webp"
                alt="Metro Starcare, Dubai, UAE"
                width={120}
                height={50}
                className="h-9 w-auto object-contain"
                priority
              />
            </Link>
            <span className="hidden sm:inline-flex px-2.5 py-1 rounded-md bg-[#F1F1F4] text-[12px] font-medium text-[#52525B]">
              {roleLabel}
            </span>
          </div>

          <nav className="flex items-center gap-1.5 overflow-x-auto" aria-label="Station Navigation">
            {visibleLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap tactile-press ${
                    active
                      ? "bg-[#FDF2F6] text-[#DB2C66]"
                      : "text-[#52525B] hover:bg-[#F1F1F4] hover:text-[#141418]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleSignOut}
              className="ml-2 px-3 py-1.5 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[12px] font-medium text-[#141418] whitespace-nowrap tactile-press"
            >
              Sign out
            </button>
          </nav>
        </div>
      </header>

      <main className="w-full max-w-[1440px] mx-auto p-4 lg:p-6 flex-1">
        <div className="mb-6 print:hidden">
          <h1 className="text-[20px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
            {title}
          </h1>
          <p className="text-[13px] text-[#71717A] mt-0.5">{subtitle}</p>
        </div>
        {children}
      </main>
      </div>
    </AuthGuard>
  );
}
