"use client";

import { useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useClinicStore } from "@/components/ClinicProvider";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { PillTone, StatusPill } from "@/components/ui/StatusPill";
import { DoctorModal } from "@/components/doctors/DoctorModal";
import { DoctorAvailability, DoctorProfile } from "@/lib/types";

function getDoctorTone(status: DoctorAvailability): PillTone {
  switch (status) {
    case "Available":
      return "positive";
    case "In Consultation":
      return "info";
    case "On Break":
      return "warn";
    case "Offline":
    default:
      return "neutral";
  }
}

export default function DoctorsPage() {
  const { doctors, users, tokens, addDoctor, updateDoctor, deleteDoctor } =
    useClinicStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<DoctorAvailability | "All">("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<DoctorProfile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DoctorProfile | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const doctorUsers = users.filter((u) => u.role === "Doctor");

  const filteredDoctors = doctors.filter((doc) => {
    if (statusFilter !== "All" && doc.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.room.toLowerCase().includes(q)
      );
    }
    return true;
  });

  function getQueueCount(doctorId: string): number {
    return tokens.filter(
      (t) => t.doctorId === doctorId && t.stage === "Consultation" && t.status !== "Completed"
    ).length;
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const result = deleteDoctor(deleteTarget.id);
    if (!result.ok) {
      setDeleteError(result.reason ?? "Unable to delete doctor.");
      return;
    }
    setDeleteTarget(null);
    setDeleteError(null);
  }

  const availableCount = doctors.filter((d) => d.status === "Available").length;
  const consultingCount = doctors.filter((d) => d.status === "In Consultation").length;
  const awayCount = doctors.filter(
    (d) => d.status === "On Break" || d.status === "Offline"
  ).length;

  return (
    <AdminShell
      title="Doctors"
      subtitle="Add, edit, or remove doctors, assign consultation rooms, and monitor queue load"
      actions={
        <button
          type="button"
          onClick={() => {
            setEditingDoctor(null);
            setModalOpen(true);
          }}
          className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press"
        >
          + Add Doctor
        </button>
      }
    >
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">Total Doctors</div>
          <div className="text-[28px] font-normal text-[#141418] tabular-nums mt-1">
            {doctors.length}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">Available Now</div>
          <div className="text-[28px] font-normal text-[#0F766E] tabular-nums mt-1">
            {availableCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">In Consultation</div>
          <div className="text-[28px] font-normal text-[#0369A1] tabular-nums mt-1">
            {consultingCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">On Break / Offline</div>
          <div className="text-[28px] font-normal text-[#52525B] tabular-nums mt-1">
            {awayCount}
          </div>
        </div>
      </div>

      {/* Doctors Table */}
      <section className="bg-white rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div className="flex items-center gap-2 flex-wrap">
            {(["All", "Available", "In Consultation", "On Break", "Offline"] as const).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium tactile-press ${
                    statusFilter === status
                      ? "bg-[#141418] text-white"
                      : "bg-[#F1F1F4] text-[#52525B] hover:text-[#141418]"
                  }`}
                >
                  {status}
                </button>
              )
            )}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctor, specialty, room..."
            className="px-3.5 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] w-full sm:w-64 focus:outline-none focus:border-[#DB2C66]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="text-[12px] font-medium text-[#71717A]">
                <th className="pb-3 font-medium">Doctor</th>
                <th className="pb-3 font-medium">Specialty</th>
                <th className="pb-3 font-medium">Room / Cabin</th>
                <th className="pb-3 font-medium">Avg Consult</th>
                <th className="pb-3 font-medium">Queue Load</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDoctors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[13px] text-[#71717A]">
                    No doctors found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredDoctors.map((doc) => {
                  const queueCount = getQueueCount(doc.id);
                  return (
                    <tr key={doc.id}>
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          <AvatarBadge name={doc.name} tone="teal" />
                          <div>
                            <div className="text-[14px] font-medium text-[#141418]">
                              {doc.name}
                            </div>
                            <div className="text-[12px] text-[#71717A]">
                              {doc.qualification} • {doc.shiftHours}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 text-[13px] text-[#52525B]">
                        {doc.specialty}
                      </td>
                      <td className="py-3.5 pr-3 text-[13px] font-medium text-[#141418] tabular-nums">
                        {doc.room}
                      </td>
                      <td className="py-3.5 pr-3 text-[13px] text-[#52525B] tabular-nums">
                        {doc.avgConsultMinutes} min
                      </td>
                      <td className="py-3.5 pr-3">
                        <span
                          className={`text-[13px] font-medium tabular-nums ${
                            queueCount >= 4 ? "text-[#BE1F54]" : "text-[#141418]"
                          }`}
                        >
                          {queueCount} waiting
                        </span>
                      </td>
                      <td className="py-3.5 pr-3">
                        <StatusPill
                          label={doc.status}
                          tone={getDoctorTone(doc.status)}
                        />
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDoctor(doc);
                              setModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[12px] font-medium text-[#141418] tactile-press"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(doc);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#FDF2F6] hover:bg-[#FCE7F3] text-[12px] font-medium text-[#BE1F54] tactile-press"
                          >
                            Delete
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
        <DoctorModal
          key={editingDoctor?.id ?? "new"}
          open={modalOpen}
          editingDoctor={editingDoctor}
          doctorUsers={doctorUsers}
          onClose={() => setModalOpen(false)}
          onSave={(payload) => {
            if (editingDoctor) {
              updateDoctor(editingDoctor.id, payload);
            } else {
              addDoctor(payload);
            }
          }}
        />
      )}

      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        title="Delete Doctor"
        subtitle={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.name} from the clinic directory?`
            : undefined
        }
      >
        <div className="flex flex-col gap-4">
          {deleteError && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#FDF2F6] text-[#BE1F54] text-[13px] font-medium">
              {deleteError}
            </div>
          )}
          <p className="text-[13px] text-[#52525B]">
            Doctors with active waiting tokens cannot be deleted until their pending tokens are reassigned or completed.
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setDeleteTarget(null);
                setDeleteError(null);
              }}
              className="px-4 py-2 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[13px] font-medium text-[#141418] tactile-press"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-[13px] font-medium text-white tactile-press"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </ModalDialog>
    </AdminShell>
  );
}
