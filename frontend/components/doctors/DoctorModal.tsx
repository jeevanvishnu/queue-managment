"use client";

import React, { useState } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { DoctorAvailability, DoctorProfile, StaffUser } from "@/lib/types";

interface DoctorModalProps {
  open: boolean;
  editingDoctor: DoctorProfile | null;
  doctorUsers: StaffUser[];
  onClose: () => void;
  onSave: (payload: Omit<DoctorProfile, "id">) => void;
}

const STATUSES: DoctorAvailability[] = [
  "Available",
  "In Consultation",
  "On Break",
  "Offline",
];

export function DoctorModal({
  open,
  editingDoctor,
  doctorUsers,
  onClose,
  onSave,
}: DoctorModalProps) {
  const [name, setName] = useState(editingDoctor?.name ?? "");
  const [qualification, setQualification] = useState(editingDoctor?.qualification ?? "MD");
  const [specialty, setSpecialty] = useState(editingDoctor?.specialty ?? "General Medicine");
  const [room, setRoom] = useState(editingDoctor?.room ?? "Room 205");
  const [avgConsultMinutes, setAvgConsultMinutes] = useState(editingDoctor?.avgConsultMinutes ?? 15);
  const [shiftHours, setShiftHours] = useState(editingDoctor?.shiftHours ?? "09:00 – 17:00");
  const [status, setStatus] = useState<DoctorAvailability>(editingDoctor?.status ?? "Available");
  const [linkedUserId, setLinkedUserId] = useState(editingDoctor?.linkedUserId ?? "");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !specialty.trim() || !room.trim()) {
      setError("Doctor name, specialty, and room number are required.");
      return;
    }
    onSave({
      name: name.trim(),
      qualification: qualification.trim() || "MD",
      specialty: specialty.trim(),
      room: room.trim(),
      avgConsultMinutes: Math.max(5, Number(avgConsultMinutes) || 15),
      shiftHours: shiftHours.trim() || "09:00 – 17:00",
      status,
      linkedUserId: linkedUserId || undefined,
    });
    onClose();
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingDoctor ? "Edit Doctor Profile" : "Add Doctor"}
      subtitle="Configure room assignment, consultation duration, and availability"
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
              Doctor Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Dr. Ahmed Al-Mansoor"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Qualification
            </label>
            <input
              type="text"
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
              placeholder="e.g., MD, Internal Medicine"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Specialty / Department
            </label>
            <input
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="e.g., Cardiology"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Room / Cabin
            </label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g., Room 201"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Avg Consult (min)
            </label>
            <input
              type="number"
              min={5}
              max={120}
              value={avgConsultMinutes}
              onChange={(e) => setAvgConsultMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] tabular-nums focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Shift Hours
            </label>
            <input
              type="text"
              value={shiftHours}
              onChange={(e) => setShiftHours(e.target.value)}
              placeholder="09:00 – 17:00"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] tabular-nums focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Availability
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as DoctorAvailability)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
            Link Staff Login (Optional)
          </label>
          <select
            value={linkedUserId}
            onChange={(e) => setLinkedUserId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
          >
            <option value="">No linked login</option>
            {doctorUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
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
            {editingDoctor ? "Save Changes" : "Add Doctor"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
