"use client";

import { useEffect, useState } from "react";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { AdminShell } from "@/components/AdminShell";
import { DoctorModal } from "@/components/doctors/DoctorModal";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { PillTone, StatusPill } from "@/components/ui/StatusPill";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  createDoctor,
  deleteDoctor,
  fetchDoctors,
  updateDoctor,
} from "@/lib/store/slices/doctorsSlice";
import { addToast } from "@/lib/store/slices/toastSlice";
import { fetchUsers } from "@/lib/store/slices/usersSlice";
import {
  formatDoctorName,
  type DoctorAvailability,
  type DoctorProfile,
} from "@/lib/types";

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
  const dispatch = useAppDispatch();
  const { summary, items: doctors, loading, deletingId, error } = useAppSelector(
    (state) => state.doctors,
  );
  const doctorUsers = useAppSelector((state) =>
    state.users.items.filter((u) => u.role === "Doctor"),
  );
  const doctorVersion = useAppSelector((state) => state.realtime.doctorVersion);
  const tokenVersion = useAppSelector((state) => state.realtime.tokenVersion);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<DoctorAvailability | "All">(
    "All",
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<DoctorProfile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DoctorProfile | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void dispatch(
      fetchDoctors({
        status: statusFilter,
        search: debouncedSearch,
      }),
    );
  }, [dispatch, statusFilter, debouncedSearch, doctorVersion, tokenVersion]);

  useEffect(() => {
    void dispatch(fetchUsers({ role: "Doctor" }));
  }, [dispatch]);

  async function handleSaveDoctor(payload: Omit<DoctorProfile, "id">) {
    if (editingDoctor) {
      try {
        const updated = await dispatch(
          updateDoctor({
            id: editingDoctor.id,
            firstName: payload.firstName,
            lastName: payload.lastName,
            qualification: payload.qualification,
            specialty: payload.specialty,
            room: payload.room,
            shiftHours: payload.shiftHours,
            status: payload.status,
            linkedUserId: payload.linkedUserId ?? null,
          }),
        ).unwrap();
        dispatch(
          addToast({
            variant: "success",
            title: "Doctor updated",
            message: `${formatDoctorName(updated)} profile saved.`,
          }),
        );
        void dispatch(
          fetchDoctors({ status: statusFilter, search: debouncedSearch }),
        );
      } catch (errorMessage) {
        dispatch(
          addToast({
            variant: "error",
            title: "Update failed",
            message:
              typeof errorMessage === "string"
                ? errorMessage
                : "Could not update doctor profile.",
          }),
        );
      }
      return;
    }

    try {
      const created = await dispatch(
        createDoctor({
          firstName: payload.firstName,
          lastName: payload.lastName,
          qualification: payload.qualification,
          specialty: payload.specialty,
          room: payload.room,
          shiftHours: payload.shiftHours,
          status: payload.status,
          linkedUserId: payload.linkedUserId ?? null,
        }),
      ).unwrap();
      dispatch(
        addToast({
          variant: "success",
          title: "Doctor added",
          message: `${formatDoctorName(created)} added to directory.`,
        }),
      );
      void dispatch(
        fetchDoctors({ status: statusFilter, search: debouncedSearch }),
      );
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Create failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not create doctor profile.",
        }),
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await dispatch(deleteDoctor(deleteTarget.id)).unwrap();
      dispatch(
        addToast({
          variant: "success",
          title: "Doctor removed",
          message: `${formatDoctorName(deleteTarget)} has been deleted.`,
        }),
      );
      setDeleteTarget(null);
      setDeleteError(null);
      void dispatch(
        fetchDoctors({ status: statusFilter, search: debouncedSearch }),
      );
    } catch (errorMessage) {
      const reason =
        typeof errorMessage === "string"
          ? errorMessage
          : "Unable to delete doctor.";
      setDeleteError(reason);
      dispatch(
        addToast({
          variant: "error",
          title: "Delete blocked",
          message: reason,
        }),
      );
    }
  }

  const totalDoctors = summary?.totalDoctors ?? doctors.length;
  const availableCount = summary?.availableNow ?? 0;
  const consultingCount = summary?.inConsultation ?? 0;
  const awayCount = summary?.onBreakOrOffline ?? 0;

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
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#FDF2F6] text-[#BE1F54] text-[13px] font-medium">
          {error}
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">Total Doctors</div>
          <div className="text-[28px] font-normal text-[#141418] tabular-nums mt-1">
            {totalDoctors}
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
            {(
              ["All", "Available", "In Consultation", "On Break", "Offline"] as const
            ).map((status) => (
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
            ))}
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
                <th className="pb-3 font-medium">Queue Load</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && doctors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center">
                    <div className="flex justify-center">
                      <HeartbeatLoader color="#ec4899" />
                    </div>
                  </td>
                </tr>
              ) : doctors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[13px] text-[#71717A]">
                    No doctors found matching your criteria.
                  </td>
                </tr>
              ) : (
                doctors.map((doc) => {
                  const queueCount = doc.queueLoad;
                  return (
                    <tr key={doc.id}>
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          <AvatarBadge name={formatDoctorName(doc)} tone="teal" />
                          <div>
                            <div className="text-[14px] font-medium text-[#141418]">
                              {formatDoctorName(doc)}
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
                            disabled={deletingId === doc.id}
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(doc);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#FDF2F6] hover:bg-[#FCE7F3] text-[12px] font-medium text-[#BE1F54] tactile-press disabled:opacity-50"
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
          onSave={(payload) => void handleSaveDoctor(payload)}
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
            ? `Are you sure you want to remove ${formatDoctorName(deleteTarget)} from the clinic directory?`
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
              disabled={Boolean(deletingId)}
              onClick={() => void handleConfirmDelete()}
              className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-[13px] font-medium text-white tactile-press disabled:opacity-50"
            >
              {deletingId ? "Deleting..." : "Confirm Delete"}
            </button>
          </div>
        </div>
      </ModalDialog>
    </AdminShell>
  );
}
