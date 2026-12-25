"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { AdminShell } from "@/components/AdminShell";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  deletePatient,
  fetchPatients,
  updatePatient,
} from "@/lib/store/slices/patientsSlice";
import type { PatientRecord } from "@/lib/types";

export default function PatientDetailsPage() {
  const dispatch = useAppDispatch();
  const { patients, totalCount, loading, saving, deletingId } = useAppSelector(
    (state) => state.patients,
  );
  const patientsVersion = useAppSelector(
    (state) => state.realtime.patientsVersion,
  );

  const [patientSearch, setPatientSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientVisits, setPatientVisits] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(patientSearch.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [patientSearch]);

  useEffect(() => {
    void dispatch(fetchPatients(debouncedSearch))
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
  }, [dispatch, debouncedSearch, patientsVersion]);

  function resetPatientForm() {
    setEditingPatientId(null);
    setPatientName("");
    setPatientPhone("");
    setPatientVisits(1);
  }

  function handleEditPatient(patient: PatientRecord) {
    setEditingPatientId(patient.id);
    setPatientName(patient.patientName);
    setPatientPhone(patient.phone);
    setPatientVisits(patient.visitCount);
  }

  async function handleSavePatient(e: FormEvent) {
    e.preventDefault();
    if (!editingPatientId || !patientName.trim() || !patientPhone.trim()) {
      return;
    }

    const promise = dispatch(
      updatePatient({
        id: editingPatientId,
        payload: {
          patientName: patientName.trim(),
          phone: patientPhone.trim(),
          visitCount: Math.max(0, Math.floor(Number(patientVisits) || 0)),
        },
      }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Saving patient details...",
      success: (updated) => `Updated patient "${updated.patientName}"`,
      error: (err: string) => err,
    });

    const result = await promise.catch(() => null);
    if (result) {
      resetPatientForm();
    }
  }

  async function handleDeletePatient(id: string) {
    const promise = dispatch(deletePatient(id)).unwrap();

    toast.promise(promise, {
      loading: "Deleting patient record...",
      success: "Patient record deleted",
      error: (err: string) => err,
    });

    const result = await promise.catch(() => null);
    if (result && editingPatientId === id) {
      resetPatientForm();
    }
  }

  return (
    <AdminShell
      title="Patient Details"
      subtitle="Manage patient names, phone numbers, and visit counts"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Patient Directory Table */}
        <div
          className={`${
            editingPatientId ? "lg:col-span-8" : "lg:col-span-12"
          } bg-white rounded-2xl p-6`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[18px] font-medium text-[#141418]">
                Registered Patients ({totalCount})
              </h2>
              <p className="text-[12px] text-[#71717A]">
                Search, edit, or remove patient visit records
              </p>
            </div>

            <input
              type="text"
              placeholder="Search name or phone..."
              value={patientSearch}
              onChange={(e) => setPatientSearch(e.target.value)}
              className="w-full sm:w-64 px-3.5 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>

          {loading && patients.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#F7F7F8] flex justify-center">
              <HeartbeatLoader color="#ec4899" />
            </div>
          ) : patients.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#F7F7F8] text-center text-[13px] text-[#71717A]">
              No matching patient records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E4E7] text-[12px] font-medium text-[#71717A]">
                    <th className="py-2.5 pr-4">Patient Name</th>
                    <th className="py-2.5 pr-4">Phone No</th>
                    <th className="py-2.5 pr-4">Patient Visits</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F4F5] text-[14px]">
                  {patients.map((patient) => {
                    const isDeleting = deletingId === patient.id;
                    return (
                      <tr key={patient.id} className="hover:bg-[#F7F7F8]/60">
                        <td className="py-3 pr-4 font-medium text-[#141418]">
                          {patient.patientName}
                        </td>
                        <td className="py-3 pr-4 text-[#52525B] tabular-nums">
                          {patient.phone}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="px-2.5 py-1 rounded-md bg-[#F0FDFA] text-[#0F766E] text-[12px] font-medium tabular-nums">
                            {patient.visitCount}{" "}
                            {patient.visitCount === 1 ? "visit" : "visits"}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isDeleting || saving}
                              onClick={() => handleEditPatient(patient)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#F7F7F8] hover:bg-[#E4E4E7]/70 disabled:opacity-50 text-[12px] font-medium text-[#141418]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting || saving}
                              onClick={() => handleDeletePatient(patient.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#DC2626] disabled:opacity-50 text-[12px] font-medium text-[#DC2626]"
                            >
                              {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Edit Patient Form (only shown when editing) */}
        {editingPatientId && (
          <div className="lg:col-span-4 bg-white rounded-2xl p-6">
            <h2 className="text-[18px] font-medium text-[#141418] mb-4">
              Edit Patient Details
            </h2>

            <form onSubmit={handleSavePatient} className="flex flex-col gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Patient Name
                </label>
                <input
                  type="text"
                  required
                  disabled={saving}
                  placeholder="Enter full name"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Phone No
                </label>
                <input
                  type="text"
                  required
                  disabled={saving}
                  placeholder="Enter phone number"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Patient Visits
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  disabled={saving}
                  value={patientVisits}
                  onChange={(e) => setPatientVisits(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] tabular-nums focus:outline-none focus:border-[#DB2C66]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] disabled:opacity-50 text-white text-[13px] font-medium tactile-press"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={resetPatientForm}
                  className="px-4 py-2.5 rounded-lg bg-[#F7F7F8] hover:bg-[#E4E4E7] disabled:opacity-50 text-[#141418] text-[13px] font-medium"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
