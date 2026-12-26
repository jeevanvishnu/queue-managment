"use client";

import React from "react";
import { PortalSidebarShell } from "./PortalSidebarShell";

interface StaffShellProps {
  title: string;
  subtitle: string;
  roleLabel: string;
  children: React.ReactNode;
}

export function StaffShell({
  title,
  subtitle,
  roleLabel,
  children,
}: StaffShellProps) {
  return (
    <PortalSidebarShell
      title={title}
      subtitle={subtitle}
      consoleLabel={roleLabel}
    >
      {children}
    </PortalSidebarShell>
  );
}
