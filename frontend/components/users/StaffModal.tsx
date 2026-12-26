"use client";

import React, { useState } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StaffRole, StaffStatus, StaffUser } from "@/lib/types";

interface StaffModalProps {
  open: boolean;
  editingUser: StaffUser | null;
  onClose: () => void;
  onSave: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password?: string;
    role: StaffRole;
    assignedStation: string;
    status: StaffStatus;
  }) => void;
}

const ROLES: StaffRole[] = ["Admin", "Receptionist", "Vitals Nurse", "Doctor"];

export function StaffModal({
  open,
  editingUser,
  onClose,
  onSave,
}: StaffModalProps) {
  const [firstName, setFirstName] = useState(editingUser?.firstName ?? "");
  const [lastName, setLastName] = useState(editingUser?.lastName ?? "");
  const [email, setEmail] = useState(editingUser?.email ?? "");
  const [phone, setPhone] = useState(editingUser?.phone ?? "");
  const [role, setRole] = useState<StaffRole>(editingUser?.role ?? "Receptionist");
  const [assignedStation, setAssignedStation] = useState(
    editingUser?.assignedStation ?? "Reception Desk 1"
  );
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<StaffStatus>(editingUser?.status ?? "Active");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setError("First name, last name, and login email are required.");
      return;
    }
    if (!editingUser && password.trim().length < 6) {
      setError("Initial password must be at least 6 characters.");
      return;
    }
    onSave({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim() || "—",
      ...(password.trim() ? { password: password.trim() } : {}),
      role,
      assignedStation: assignedStation.trim() || "Unassigned",
      status,
    });
    onClose();
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingUser ? "Edit Staff Member" : "Add Staff Member"}
      subtitle={
        editingUser
          ? "Update login details, role assignment, or account status"
          : "Create a new staff login and assign a clinic role"
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-lg bg-[#FDF2F6] text-[#BE1F54] text-[13px] font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              First Name
            </label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Enter first name"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Last Name
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Enter last name"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Login Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter login email"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Assign Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Assigned Station / Room
            </label>
            <input
              type="text"
              value={assignedStation}
              onChange={(e) => setAssignedStation(e.target.value)}
              placeholder="Enter assigned station or room"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              {editingUser ? "Reset Password (optional)" : "Initial Password"}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={editingUser ? "Leave blank to keep current" : "Enter password (min 6 characters)"}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Account Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as StaffStatus)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
            >
              <option value="Active">Active</option>
              <option value="Disabled">Disabled</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E4E4E7]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[13px] font-medium text-[#141418] tactile-press"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-[13px] font-medium text-white tactile-press"
          >
            {editingUser ? "Save Changes" : "Create Staff Login"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
