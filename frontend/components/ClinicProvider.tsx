"use client";

import React, { createContext, useContext, useState } from "react";
import {
  INITIAL_DOCTORS,
  INITIAL_KIOSK_CONFIG,
  INITIAL_KIOSKS,
  INITIAL_PERMISSIONS,
  INITIAL_TOKENS,
  INITIAL_TV_CONFIG,
  INITIAL_TV_DEVICES,
  INITIAL_USERS,
} from "@/lib/mockData";
import {
  DoctorProfile,
  KioskConfig,
  KioskDevice,
  RolePermission,
  StaffRole,
  StaffUser,
  TokenItem,
  TokenStage,
  TokenStatus,
  TvConfig,
  TvDevice,
} from "@/lib/types";

interface ClinicContextValue {
  tokens: TokenItem[];
  users: StaffUser[];
  doctors: DoctorProfile[];
  permissions: RolePermission[];
  kiosks: KioskDevice[];
  kioskConfig: KioskConfig;
  tvDevices: TvDevice[];
  tvConfig: TvConfig;
  updateTokenStage: (tokenId: string, stage: TokenStage, status?: TokenStatus) => void;
  addUser: (user: Omit<StaffUser, "id" | "lastLogin">) => void;
  updateUser: (id: string, patch: Partial<StaffUser>) => void;
  toggleUserStatus: (id: string) => void;
  togglePermission: (permissionId: string, role: StaffRole) => void;
  addDoctor: (doctor: Omit<DoctorProfile, "id">) => void;
  updateDoctor: (id: string, patch: Partial<DoctorProfile>) => void;
  deleteDoctor: (id: string) => { ok: boolean; reason?: string };
  toggleKioskDevice: (id: string) => void;
  updateKioskConfig: (patch: Partial<KioskConfig>) => void;
  toggleTvDevice: (id: string) => void;
  updateTvConfig: (patch: Partial<TvConfig>) => void;
}

const ClinicContext = createContext<ClinicContextValue | null>(null);

export function ClinicProvider({ children }: { children: React.ReactNode }) {
  const [tokens, setTokens] = useState<TokenItem[]>(INITIAL_TOKENS);
  const [users, setUsers] = useState<StaffUser[]>(INITIAL_USERS);
  const [doctors, setDoctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [permissions, setPermissions] = useState<RolePermission[]>(INITIAL_PERMISSIONS);
  const [kiosks, setKiosks] = useState<KioskDevice[]>(INITIAL_KIOSKS);
  const [kioskConfig, setKioskConfig] = useState<KioskConfig>(INITIAL_KIOSK_CONFIG);
  const [tvDevices, setTvDevices] = useState<TvDevice[]>(INITIAL_TV_DEVICES);
  const [tvConfig, setTvConfig] = useState<TvConfig>(INITIAL_TV_CONFIG);

  function updateTokenStage(tokenId: string, stage: TokenStage, status?: TokenStatus) {
    setTokens((prev) =>
      prev.map((item) =>
        item.id === tokenId
          ? {
              ...item,
              stage,
              status: status ?? (stage === "Completed" ? "Completed" : "Waiting"),
            }
          : item
      )
    );
  }

  function addUser(user: Omit<StaffUser, "id" | "lastLogin">) {
    const newUser: StaffUser = {
      ...user,
      id: `usr-${Date.now()}`,
      lastLogin: "Never (Invited)",
    };
    setUsers((prev) => [newUser, ...prev]);
  }

  function updateUser(id: string, patch: Partial<StaffUser>) {
    setUsers((prev) => prev.map((user) => (user.id === id ? { ...user, ...patch } : user)));
  }

  function toggleUserStatus(id: string) {
    setUsers((prev) =>
      prev.map((user) =>
        user.id === id
          ? { ...user, status: user.status === "Active" ? "Disabled" : "Active" }
          : user
      )
    );
  }

  function togglePermission(permissionId: string, role: StaffRole) {
    if (role === "Admin") return;
    setPermissions((prev) =>
      prev.map((perm) =>
        perm.id === permissionId
          ? {
              ...perm,
              roles: { ...perm.roles, [role]: !perm.roles[role] },
            }
          : perm
      )
    );
  }

  function addDoctor(doctor: Omit<DoctorProfile, "id">) {
    const newDoctor: DoctorProfile = {
      ...doctor,
      id: `doc-${Date.now()}`,
    };
    setDoctors((prev) => [newDoctor, ...prev]);
  }

  function updateDoctor(id: string, patch: Partial<DoctorProfile>) {
    setDoctors((prev) => prev.map((doc) => (doc.id === id ? { ...doc, ...patch } : doc)));
  }

  function deleteDoctor(id: string): { ok: boolean; reason?: string } {
    const activeWaitingCount = tokens.filter(
      (t) => t.doctorId === id && t.stage !== "Completed" && t.status !== "Completed"
    ).length;

    if (activeWaitingCount > 0) {
      return {
        ok: false,
        reason: `Cannot delete doctor while ${activeWaitingCount} active token(s) are assigned to their queue.`,
      };
    }

    setDoctors((prev) => prev.filter((doc) => doc.id !== id));
    return { ok: true };
  }

  function toggleKioskDevice(id: string) {
    setKiosks((prev) =>
      prev.map((device) =>
        device.id === id ? { ...device, enabled: !device.enabled } : device
      )
    );
  }

  function updateKioskConfig(patch: Partial<KioskConfig>) {
    setKioskConfig((prev) => ({ ...prev, ...patch }));
  }

  function toggleTvDevice(id: string) {
    setTvDevices((prev) =>
      prev.map((device) =>
        device.id === id ? { ...device, enabled: !device.enabled } : device
      )
    );
  }

  function updateTvConfig(patch: Partial<TvConfig>) {
    setTvConfig((prev) => ({ ...prev, ...patch }));
  }

  return (
    <ClinicContext.Provider
      value={{
        tokens,
        users,
        doctors,
        permissions,
        kiosks,
        kioskConfig,
        tvDevices,
        tvConfig,
        updateTokenStage,
        addUser,
        updateUser,
        toggleUserStatus,
        togglePermission,
        addDoctor,
        updateDoctor,
        deleteDoctor,
        toggleKioskDevice,
        updateKioskConfig,
        toggleTvDevice,
        updateTvConfig,
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
}

export function useClinicStore(): ClinicContextValue {
  const ctx = useContext(ClinicContext);
  if (!ctx) {
    throw new Error("useClinicStore must be used inside ClinicProvider");
  }
  return ctx;
}
