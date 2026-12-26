"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { AdminShell } from "@/components/AdminShell";
import { StaffModal } from "@/components/users/StaffModal";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  createStaffFromRoles,
  fetchPermissions,
  fetchRoleSummary,
  togglePermission,
} from "@/lib/store/slices/rolesSlice";
import { addToast } from "@/lib/store/slices/toastSlice";
import type { StaffRole, StaffStatus } from "@/lib/types";

const ROLE_META: { role: StaffRole; description: string; accent: string }[] = [
  {
    role: "Admin",
    description:
      "Full clinic configuration, staff & doctor CRUD, kiosk/TV control, and queue overrides.",
    accent: "#DB2C66",
  },
  {
    role: "Receptionist",
    description:
      "Walk-in token issuance, appointment check-in, and reception desk queue calling.",
    accent: "#0D9488",
  },
  {
    role: "Vitals Nurse",
    description:
      "Nursing triage queue, vital signs recording, and forwarding patients to doctors.",
    accent: "#0284C7",
  },
  {
    role: "Doctor",
    description:
      "Assigned consultation queue, calling next patient, and completing visits.",
    accent: "#D97706",
  },
];

export default function RoleManagementPage() {
  const dispatch = useAppDispatch();
  const { summary, permissions, loading, togglingKey, error } = useAppSelector(
    (state) => state.roles,
  );
  const permissionsVersion = useAppSelector(
    (state) => state.realtime.permissionsVersion,
  );
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    void dispatch(fetchRoleSummary());
  }, [dispatch]);

  useEffect(() => {
    void dispatch(fetchPermissions());
  }, [dispatch, permissionsVersion]);

  async function handleTogglePermission(
    id: string,
    role: StaffRole,
    currentEnabled: boolean,
    capability: string,
  ) {
    if (role === "Admin") {
      return;
    }

    try {
      await dispatch(
        togglePermission({ id, role, enabled: !currentEnabled }),
      ).unwrap();
      dispatch(
        addToast({
          variant: "success",
          title: "Permission updated",
          message: `${capability} ${!currentEnabled ? "enabled" : "disabled"} for ${role}.`,
        }),
      );
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Update failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not update role permission.",
        }),
      );
    }
  }

  async function handleCreateStaff(payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password?: string;
    role: StaffRole;
    assignedStation: string;
    status: StaffStatus;
  }) {
    if (!payload.password) {
      return;
    }

    try {
      await dispatch(
        createStaffFromRoles({
          firstName: payload.firstName,
          lastName: payload.lastName,
          email: payload.email,
          phone: payload.phone === "—" ? undefined : payload.phone,
          password: payload.password,
          role: payload.role,
          assignedStation: payload.assignedStation,
          status: payload.status,
        }),
      ).unwrap();
      dispatch(
        addToast({
          variant: "success",
          title: "Staff member added",
          message: `${payload.firstName} ${payload.lastName} (${payload.role}) created.`,
        }),
      );
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Create failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not create staff member.",
        }),
      );
    }
  }

  return (
    <AdminShell
      title="Role Management"
      subtitle="Define access boundaries and assign staff logins across Admin, Receptionist, Vitals Nurse, and Doctor"
      actions={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press"
        >
          + Add Staff Member
        </button>
      }
    >
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#FDF2F6] text-[#BE1F54] text-[13px] font-medium">
          {error}
        </div>
      )}

      {/* 4-Up Role Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {ROLE_META.map((item) => {
          const summaryItem = summary.find((s) => s.role === item.role);
          const activeCount = summaryItem?.activeLogins ?? 0;

          return (
            <div
              key={item.role}
              className="bg-white rounded-2xl p-6 flex flex-col justify-between min-h-[156px]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className="inline-block w-2 h-2 rounded-full mr-2"
                    style={{ backgroundColor: item.accent }}
                  />
                  <span className="text-[15px] font-medium text-[#141418]">
                    {item.role}
                  </span>
                </div>
                <Link
                  href={`/admin/users?role=${encodeURIComponent(item.role)}`}
                  aria-label={`View ${item.role} users`}
                  className="w-8 h-8 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] flex items-center justify-center text-[#141418] text-xs tactile-press"
                >
                  ↗
                </Link>
              </div>

              <p className="text-[12px] text-[#71717A] leading-relaxed my-3">
                {item.description}
              </p>

              <div className="text-[13px] font-medium text-[#141418] tabular-nums">
                {activeCount} active login{activeCount === 1 ? "" : "s"}
              </div>
            </div>
          );
        })}
      </div>

      {/* Role Permissions Matrix */}
      <section className="bg-white rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
          <div>
            <h2 className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
              Role Permission Matrix
            </h2>
            <p className="text-[12px] text-[#71717A] mt-0.5">
              Toggle operational capabilities per role (Admin permissions are locked)
            </p>
          </div>
          <Link
            href="/admin/users"
            className="px-3.5 py-2 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[13px] font-medium text-[#141418] tactile-press self-start sm:self-auto"
          >
            Manage All Staff
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="text-[12px] font-medium text-[#71717A] border-b border-[#E4E4E7]">
                <th className="pb-3 font-medium">Capability</th>
                {ROLE_META.map((r) => (
                  <th key={r.role} className="pb-3 font-medium text-center">
                    {r.role}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && permissions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center">
                    <div className="flex justify-center">
                      <HeartbeatLoader color="#ec4899" />
                    </div>
                  </td>
                </tr>
              ) : (
                permissions.map((perm) => (
                  <tr key={perm.id} className="border-b border-[#E4E4E7]/50 last:border-0">
                    <td className="py-4 pr-4">
                      <div className="text-[14px] font-medium text-[#141418]">
                        {perm.capability}
                      </div>
                      <div className="text-[12px] text-[#71717A]">
                        {perm.description}
                      </div>
                    </td>
                    {ROLE_META.map((r) => {
                      const enabled = perm.roles[r.role];
                      const isAdmin = r.role === "Admin";
                      const isToggling = togglingKey === `${perm.id}:${r.role}`;
                      return (
                        <td key={r.role} className="py-4 text-center">
                          <button
                            type="button"
                            disabled={isAdmin || isToggling}
                            onClick={() =>
                              void handleTogglePermission(
                                perm.id,
                                r.role,
                                enabled,
                                perm.capability,
                              )
                            }
                            aria-label={`${perm.capability} for ${r.role}`}
                            className={`w-10 h-6 rounded-full p-0.5 transition-colors inline-flex items-center ${
                              enabled ? "bg-[#0D9488]" : "bg-[#E4E4E7]"
                            } ${
                              isAdmin || isToggling
                                ? "opacity-60 cursor-not-allowed"
                                : "cursor-pointer"
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                                enabled ? "translate-x-4" : "translate-x-0"
                              }`}
                            />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <StaffModal
          open={modalOpen}
          editingUser={null}
          onClose={() => setModalOpen(false)}
          onSave={(payload) => void handleCreateStaff(payload)}
        />
      )}
    </AdminShell>
  );
}
