"use client";

import React, { useState } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import {
  DoctorAvailability,
  DoctorProfile,
} from "@/lib/types";

interface DoctorModalProps {
  open: boolean;
  editingDoctor: DoctorProfile | null;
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
  onClose,
  onSave,
}: DoctorModalProps) {
  const [firstName, setFirstName] = useState(editingDoctor?.firstName ?? "");
  const [lastName, setLastName] = useState(editingDoctor?.lastName ?? "");
  const [specialty, setSpecialty] = useState(editingDoctor?.specialty ?? "General Medicine");
  const [room, setRoom] = useState(editingDoctor?.room ?? "Room 205");
  const [shiftHours, setShiftHours] = useState(editingDoctor?.shiftHours ?? "09:00 – 17:00");
  const [status, setStatus] = useState<DoctorAvailability>(editingDoctor?.status ?? "Available");
  const [appointmentEnabled, setAppointmentEnabled] = useState<boolean>(
    editingDoctor?.appointmentEnabled ?? false,
  );
  const [slotDurationMinutes, setSlotDurationMinutes] = useState<number>(
    editingDoctor?.slotDurationMinutes ?? 30,
  );
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !specialty.trim() || !room.trim()) {
      setError("First name, last name, specialty, and room number are required.");
      return;
    }
    onSave({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      specialty: specialty.trim(),
      room: room.trim(),
      avgConsultMinutes: editingDoctor?.avgConsultMinutes ?? 15,
      shiftHours: shiftHours.trim() || "09:00 – 17:00",
      status,
      appointmentEnabled,
      slotDurationMinutes,
    });
    onClose();
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Edit Doctor Profile"
      subtitle="Configure room assignment and availability"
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
              Specialty / Department
            </label>
            <input
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Enter specialty"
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
              placeholder="Enter room or cabin"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Shift Hours
            </label>
            <input
              type="text"
              value={shiftHours}
              onChange={(e) => setShiftHours(e.target.value)}
              placeholder="Enter shift hours"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] cursor-pointer">
            <div>
              <div className="text-[13px] font-medium text-[#141418]">
                Appointment Enabled
              </div>
              <div className="text-[11px] text-[#71717A]">
                Show doctor in Kiosk & Reception Appointments
              </div>
            </div>
            <input
              type="checkbox"
              checked={appointmentEnabled}
              onChange={(e) => setAppointmentEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#DB2C66]"
            />
          </label>
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Slot Duration
            </label>
            <select
              value={slotDurationMinutes}
              onChange={(e) => setSlotDurationMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
            >
              {[15, 20, 30, 60].map((mins) => (
                <option key={mins} value={mins}>
                  {mins} minutes
                </option>
              ))}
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
            Save Changes
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
