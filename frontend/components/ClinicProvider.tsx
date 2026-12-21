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
  VisitType,
  VitalsRecord,
} from "@/lib/types";

interface IssueTokenInput {
  patientName: string;
  mobile: string;
  visitType: VisitType;
}

interface CreateVitalTokenInput {
  patientName: string;
  mobile: string;
  visitType: VisitType;
  doctorId: string;
}

interface ClinicContextValue {
  tokens: TokenItem[];
  users: StaffUser[];
  doctors: DoctorProfile[];
  permissions: RolePermission[];
  kiosks: KioskDevice[];
  kioskConfig: KioskConfig;
  tvDevices: TvDevice[];
  tvConfig: TvConfig;
  issuePatientToken: (input: IssueTokenInput) => TokenItem;
  createVitalToken: (input: CreateVitalTokenInput) => TokenItem;
  callToken: (tokenId: string) => void;
  holdToken: (tokenId: string) => void;
  removeToken: (tokenId: string) => void;
  transferToDoctor: (tokenId: string, doctorId: string) => void;
  completeReception: (tokenId: string, doctorId: string) => void;
  completeVitals: (tokenId: string, vitals: VitalsRecord, doctorId: string) => void;
  completeConsultation: (tokenId: string, notes?: string) => void;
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

  function issuePatientToken(input: IssueTokenInput): TokenItem {
    const prefix = input.visitType === "Walk-in" ? "W" : "A";
    const existingCount = tokens.filter((t) => t.visitType === input.visitType).length;
    const nextNum = 100 + existingCount + 1;
    const now = new Date();
    const slotDate = now.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const slotTime = new Date(now.getTime() + 15 * 60000).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const issuedAt = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    const created: TokenItem = {
      id: `tok-${Date.now()}`,
      tokenNumber: `${prefix}-${nextNum}`,
      patientName: input.patientName.trim(),
      patientMeta: input.mobile.trim(),
      visitType: input.visitType,
      stage: "Reception",
      assignedTo: "Desk 1",
      waitMinutes: 0,
      status: "Waiting",
      issuedAt,
      slotTime,
      slotDate,
    };

    setTokens((prev) => [created, ...prev]);
    return created;
  }

  function createVitalToken(input: CreateVitalTokenInput): TokenItem {
    const vitalPrefixCount = tokens.filter((t) =>
      t.tokenNumber.startsWith("V-")
    ).length;
    const nextNum = 100 + vitalPrefixCount + 1;
    const now = new Date();
    const doc = doctors.find((d) => d.id === input.doctorId);
    const issuedAt = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const slotDate = now.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const created: TokenItem = {
      id: `tok-${Date.now()}`,
      tokenNumber: `V-${nextNum}`,
      patientName: input.patientName.trim(),
      patientMeta: input.mobile.trim() || "Reception",
      visitType: input.visitType,
      stage: "Vital Signs",
      assignedTo: doc?.name ?? "Vitals Bay 1",
      doctorId: doc?.id ?? input.doctorId,
      waitMinutes: 0,
      status: "Waiting",
      issuedAt,
      slotDate,
    };

    setTokens((prev) => [created, ...prev]);
    return created;
  }

  function callToken(tokenId: string) {
    setTokens((prev) => {
      const target = prev.find((item) => item.id === tokenId);
      if (!target) return prev;
      return prev.map((item) => {
        if (item.id === tokenId) {
          return { ...item, status: "In Progress" };
        }
        if (item.stage === target.stage && item.status === "In Progress") {
          return { ...item, status: "Waiting" };
        }
        return item;
      });
    });
  }

  function holdToken(tokenId: string) {
    setTokens((prev) =>
      prev.map((item) =>
        item.id === tokenId ? { ...item, status: "On Hold" } : item
      )
    );
  }

  function removeToken(tokenId: string) {
    setTokens((prev) => prev.filter((item) => item.id !== tokenId));
  }

  function transferToDoctor(tokenId: string, doctorId: string) {
    const doc = doctors.find((d) => d.id === doctorId);
    setTokens((prev) =>
      prev.map((item) =>
        item.id === tokenId
          ? {
              ...item,
              stage: "Consultation",
              status: "Waiting",
              doctorId: doc?.id ?? doctorId,
              assignedTo: doc?.name ?? item.assignedTo,
            }
          : item
      )
    );
  }

  function completeReception(tokenId: string, doctorId: string) {
    const doc = doctors.find((d) => d.id === doctorId);
    setTokens((prev) =>
      prev.map((item) =>
        item.id === tokenId
          ? {
              ...item,
              stage: "Vital Signs",
              status: "Waiting",
              doctorId: doc?.id ?? doctorId,
              assignedTo: doc?.name ?? item.assignedTo,
            }
          : item
      )
    );
  }

  function completeVitals(tokenId: string, vitals: VitalsRecord, doctorId: string) {
    const doc = doctors.find((d) => d.id === doctorId);
    setTokens((prev) =>
      prev.map((item) =>
        item.id === tokenId
          ? {
              ...item,
              stage: "Consultation",
              status: "Waiting",
              vitals,
              doctorId: doc?.id ?? doctorId,
              assignedTo: doc?.name ?? item.assignedTo,
            }
          : item
      )
    );
  }

  function completeConsultation(tokenId: string, notes?: string) {
    setTokens((prev) =>
      prev.map((item) =>
        item.id === tokenId
          ? {
              ...item,
              stage: "Completed",
              status: "Completed",
              consultationNotes: notes?.trim() || undefined,
            }
          : item
      )
    );
  }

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
        issuePatientToken,
        createVitalToken,
        callToken,
        holdToken,
        removeToken,
        transferToDoctor,
        completeReception,
        completeVitals,
        completeConsultation,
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
