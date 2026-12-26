"use client";

import React from "react";
import { PortalSidebarShell } from "./PortalSidebarShell";

interface AdminShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminShell({ title, subtitle, actions, children }: AdminShellProps) {
  return (
    <PortalSidebarShell title={title} subtitle={subtitle} actions={actions}>
      {children}
    </PortalSidebarShell>
  );
}
