"use client";

import { useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useClinicStore } from "@/components/ClinicProvider";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { StatusPill } from "@/components/ui/StatusPill";
import { StaffModal } from "@/components/users/StaffModal";
import { StaffRole, StaffStatus, StaffUser } from "@/lib/types";

const ROLE_FILTERS: (StaffRole | "All")[] = [
  "All",
  "Admin",
  "Receptionist",
  "Vitals Nurse",
  "Doctor",
];

export default function UsersPage() {
  const { users, addUser, updateUser, toggleUserStatus } = useClinicStore();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<StaffRole | "All">("All");
  const [statusFilter, setStatusFilter] = useState<StaffStatus | "All">("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);

  const filteredUsers = users.filter((user) => {
    if (roleFilter !== "All" && user.role !== roleFilter) return false;
    if (statusFilter !== "All" && user.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        user.assignedStation.toLowerCase().includes(q)
      );
    }
    return true;
  });

  function handleOpenCreate() {
    setEditingUser(null);
    setModalOpen(true);
  }

  function handleOpenEdit(user: StaffUser) {
    setEditingUser(user);
    setModalOpen(true);
  }

  return (
    <AdminShell
      title="Staff & Users"
      subtitle="Add, edit, or disable staff logins and manage role assignments"
      actions={
        <button
          type="button"
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press"
        >
          + Add Staff Member
        </button>
      }
    >
      <section className="bg-white rounded-2xl p-6">
        {/* Search & Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-5">
          <div className="flex items-center gap-2 flex-wrap">
            {ROLE_FILTERS.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium tactile-press ${
                  roleFilter === role
                    ? "bg-[#141418] text-white"
                    : "bg-[#F1F1F4] text-[#52525B] hover:text-[#141418]"
                }`}
              >
                {role}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, station..."
              className="px-3.5 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] w-full sm:w-60 focus:outline-none focus:border-[#DB2C66]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StaffStatus | "All")}
              aria-label="Filter by status"
              className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Disabled">Disabled</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="text-[12px] font-medium text-[#71717A]">
                <th className="pb-3 font-medium">Staff Member</th>
                <th className="pb-3 font-medium">Role</th>
                <th className="pb-3 font-medium">Assigned Station</th>
                <th className="pb-3 font-medium">Last Login</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[13px] text-[#71717A]">
                    No staff members match your filters.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-3">
                        <AvatarBadge
                          name={user.name}
                          tone={user.role === "Admin" ? "primary" : "teal"}
                        />
                        <div>
                          <div className="text-[14px] font-medium text-[#141418]">
                            {user.name}
                          </div>
                          <div className="text-[12px] text-[#71717A]">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-3">
                      <span className="inline-flex px-2.5 py-1 rounded-md bg-[#F1F1F4] text-[#141418] text-[12px] font-medium">
                        {user.role}
                      </span>
                    </td>
                    <td className="py-3.5 pr-3 text-[13px] text-[#52525B]">
                      {user.assignedStation}
                    </td>
                    <td className="py-3.5 pr-3 text-[13px] text-[#52525B] tabular-nums">
                      {user.lastLogin}
                    </td>
                    <td className="py-3.5 pr-3">
                      <StatusPill
                        label={user.status}
                        tone={user.status === "Active" ? "positive" : "critical"}
                      />
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(user)}
                          className="px-3 py-1.5 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[12px] font-medium text-[#141418] tactile-press"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleUserStatus(user.id)}
                          className={`px-3 py-1.5 rounded-lg text-[12px] font-medium tactile-press ${
                            user.status === "Active"
                              ? "bg-[#FDF2F6] hover:bg-[#FCE7F3] text-[#BE1F54]"
                              : "bg-[#F0FDFA] hover:bg-[#CCFBF1] text-[#0F766E]"
                          }`}
                        >
                          {user.status === "Active" ? "Disable" : "Enable"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <StaffModal
          key={editingUser?.id ?? "new"}
          open={modalOpen}
          editingUser={editingUser}
          onClose={() => setModalOpen(false)}
          onSave={(payload) => {
            if (editingUser) {
              updateUser(editingUser.id, payload);
            } else {
              addUser(payload);
            }
          }}
        />
      )}
    </AdminShell>
  );
}
