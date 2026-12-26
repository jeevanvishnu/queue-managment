"use client";

import { useEffect, useState } from "react";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { AdminShell } from "@/components/AdminShell";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { StatusPill } from "@/components/ui/StatusPill";
import { StaffModal } from "@/components/users/StaffModal";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { addToast } from "@/lib/store/slices/toastSlice";
import {
  createUser,
  fetchUsers,
  toggleUserStatus,
  updateUser,
} from "@/lib/store/slices/usersSlice";
import {
  formatUserName,
  type StaffRole,
  type StaffStatus,
  type StaffUser,
} from "@/lib/types";

const ROLE_FILTERS: (StaffRole | "All")[] = [
  "All",
  "Admin",
  "Receptionist",
  "Vitals Nurse",
  "Doctor",
];

function isStaffRole(value: string | null): value is StaffRole {
  return (
    value === "Admin" ||
    value === "Receptionist" ||
    value === "Vitals Nurse" ||
    value === "Doctor"
  );
}

export default function UsersPage() {
  const dispatch = useAppDispatch();
  const { items: users, loading, togglingId, error } = useAppSelector(
    (state) => state.users,
  );

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<StaffRole | "All">(() => {
    if (typeof window === "undefined") {
      return "All";
    }
    const initialRole = new URLSearchParams(window.location.search).get("role");
    return isStaffRole(initialRole) ? initialRole : "All";
  });
  const [statusFilter, setStatusFilter] = useState<StaffStatus | "All">("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void dispatch(
      fetchUsers({
        role: roleFilter,
        status: statusFilter,
        search: debouncedSearch,
      }),
    );
  }, [dispatch, roleFilter, statusFilter, debouncedSearch]);

  function handleOpenCreate() {
    setEditingUser(null);
    setModalOpen(true);
  }

  function handleOpenEdit(user: StaffUser) {
    setEditingUser(user);
    setModalOpen(true);
  }

  async function handleSaveUser(payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password?: string;
    role: StaffRole;
    assignedStation: string;
    status: StaffStatus;
  }) {
    if (editingUser) {
      try {
        const updated = await dispatch(
          updateUser({
            id: editingUser.id,
            firstName: payload.firstName,
            lastName: payload.lastName,
            email: payload.email,
            phone: payload.phone,
            ...(payload.password ? { password: payload.password } : {}),
            role: payload.role,
            assignedStation: payload.assignedStation,
            status: payload.status,
          }),
        ).unwrap();
        dispatch(
          addToast({
            variant: "success",
            title: "Staff updated",
            message: `${formatUserName(updated)} profile saved.`,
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
                : "Could not update staff member.",
          }),
        );
      }
      return;
    }

    if (!payload.password) {
      return;
    }

    try {
      const created = await dispatch(
        createUser({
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
          message: `${formatUserName(created)} (${created.role}) created.`,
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

  async function handleToggleStatus(user: StaffUser) {
    const nextStatus: StaffStatus =
      user.status === "Active" ? "Disabled" : "Active";

    try {
      const updated = await dispatch(
        toggleUserStatus({ id: user.id, status: nextStatus }),
      ).unwrap();
      dispatch(
        addToast({
          variant: "success",
          title: "Status updated",
          message: `${formatUserName(updated)} is now ${updated.status}.`,
        }),
      );
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Status update failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not update user status.",
        }),
      );
    }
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
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#FDF2F6] text-[#BE1F54] text-[13px] font-medium">
          {error}
        </div>
      )}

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
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center">
                    <div className="flex justify-center">
                      <HeartbeatLoader color="#ec4899" />
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[13px] text-[#71717A]">
                    No staff members match your filters.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isToggling = togglingId === user.id;
                  return (
                    <tr key={user.id}>
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          <AvatarBadge
                            name={formatUserName(user)}
                            tone={user.role === "Admin" ? "primary" : "teal"}
                          />
                          <div>
                            <div className="text-[14px] font-medium text-[#141418]">
                              {formatUserName(user)}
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
                            disabled={isToggling}
                            onClick={() => void handleToggleStatus(user)}
                            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium tactile-press disabled:opacity-50 ${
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
                  );
                })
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
          onSave={(payload) => void handleSaveUser(payload)}
        />
      )}
    </AdminShell>
  );
}
