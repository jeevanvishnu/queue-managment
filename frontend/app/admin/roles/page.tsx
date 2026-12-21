"use client";

import { useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { useClinicStore } from "@/components/ClinicProvider";
import { StaffModal } from "@/components/users/StaffModal";
import { StaffRole } from "@/lib/types";

const ROLE_META: { role: StaffRole; description: string; accent: string }[] = [
  {
    role: "Admin",
    description: "Full clinic configuration, staff & doctor CRUD, kiosk/TV control, and queue overrides.",
    accent: "#DB2C66",
  },
  {
    role: "Receptionist",
    description: "Walk-in token issuance, appointment check-in, and reception desk queue calling.",
    accent: "#0D9488",
  },
  {
    role: "Vitals Nurse",
    description: "Nursing triage queue, vital signs recording, and forwarding patients to doctors.",
    accent: "#0284C7",
  },
  {
    role: "Doctor",
    description: "Assigned consultation queue, calling next patient, and completing visits.",
    accent: "#D97706",
  },
];

export default function RoleManagementPage() {
  const { users, permissions, togglePermission, addUser } = useClinicStore();
  const [modalOpen, setModalOpen] = useState(false);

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
      {/* 4-Up Role Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {ROLE_META.map((item) => {
          const activeCount = users.filter(
            (u) => u.role === item.role && u.status === "Active"
          ).length;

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
              {permissions.map((perm) => (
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
                    return (
                      <td key={r.role} className="py-4 text-center">
                        <button
                          type="button"
                          disabled={isAdmin}
                          onClick={() => togglePermission(perm.id, r.role)}
                          aria-label={`${perm.capability} for ${r.role}`}
                          className={`w-10 h-6 rounded-full p-0.5 transition-colors inline-flex items-center ${
                            enabled ? "bg-[#0D9488]" : "bg-[#E4E4E7]"
                          } ${isAdmin ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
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
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <StaffModal
          open={modalOpen}
          editingUser={null}
          onClose={() => setModalOpen(false)}
          onSave={(payload) => addUser(payload)}
        />
      )}
    </AdminShell>
  );
}
