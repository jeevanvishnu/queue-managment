"use client";

import { FormEvent, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

interface PatientDetail {
  id: string;
  name: string;
  phone: string;
  visits: number;
}

const INITIAL_PATIENTS: PatientDetail[] = [
  { id: "pat-1", name: "Amina Al-Mansoor", phone: "+971 50 482 1930", visits: 4 },
  { id: "pat-2", name: "Rahul Nair", phone: "+971 55 319 8421", visits: 2 },
  { id: "pat-3", name: "Sarah Jenkins", phone: "+971 52 774 0192", visits: 7 },
  { id: "pat-4", name: "Omar Farooq", phone: "+971 56 903 4418", visits: 1 },
  { id: "pat-5", name: "Priya Menon", phone: "+971 58 214 6670", visits: 5 },
];

export default function PatientDetailsPage() {
  const [patients, setPatients] = useState<PatientDetail[]>(INITIAL_PATIENTS);
  const [patientSearch, setPatientSearch] = useState("");
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientVisits, setPatientVisits] = useState(1);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  function showToast(message: string) {
    setSavedToast(message);
    setTimeout(() => setSavedToast(null), 3000);
  }

  function resetPatientForm() {
    setEditingPatientId(null);
    setPatientName("");
    setPatientPhone("");
    setPatientVisits(1);
  }

  function handleEditPatient(patient: PatientDetail) {
    setEditingPatientId(patient.id);
    setPatientName(patient.name);
    setPatientPhone(patient.phone);
    setPatientVisits(patient.visits);
  }

  function handleSavePatient(e: FormEvent) {
    e.preventDefault();
    if (!editingPatientId || !patientName.trim() || !patientPhone.trim()) return;

    setPatients((prev) =>
      prev.map((p) =>
        p.id === editingPatientId
          ? {
              ...p,
              name: patientName.trim(),
              phone: patientPhone.trim(),
              visits: Math.max(0, Number(patientVisits) || 0),
            }
          : p
      )
    );
    showToast(`Updated patient "${patientName.trim()}".`);
    resetPatientForm();
  }

  function handleDeletePatient(id: string) {
    setPatients((prev) => prev.filter((p) => p.id !== id));
    if (editingPatientId === id) {
      resetPatientForm();
    }
    showToast("Patient record deleted.");
  }

  const filteredPatients = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.phone.toLowerCase().includes(patientSearch.toLowerCase())
  );

  return (
    <AdminShell
      title="Patient Details"
      subtitle="Manage patient names, phone numbers, and visit counts"
    >
      {savedToast && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#F0FDFA] text-[#0F766E] text-[13px] font-medium flex items-center justify-between">
          <span>{savedToast}</span>
          <button
            type="button"
            onClick={() => setSavedToast(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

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
                Registered Patients ({filteredPatients.length})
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

          {filteredPatients.length === 0 ? (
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
                  {filteredPatients.map((patient) => (
                    <tr key={patient.id} className="hover:bg-[#F7F7F8]/60">
                      <td className="py-3 pr-4 font-medium text-[#141418]">
                        {patient.name}
                      </td>
                      <td className="py-3 pr-4 text-[#52525B] tabular-nums">
                        {patient.phone}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="px-2.5 py-1 rounded-md bg-[#F0FDFA] text-[#0F766E] text-[12px] font-medium tabular-nums">
                          {patient.visits} {patient.visits === 1 ? "visit" : "visits"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditPatient(patient)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F7F7F8] hover:bg-[#E4E4E7]/70 text-[12px] font-medium text-[#141418]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePatient(patient.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#DC2626] text-[12px] font-medium text-[#DC2626]"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
                  placeholder="Full name"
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
                  placeholder="+971 50 000 0000"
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
                  value={patientVisits}
                  onChange={(e) => setPatientVisits(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] tabular-nums focus:outline-none focus:border-[#DB2C66]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={resetPatientForm}
                  className="px-4 py-2.5 rounded-lg bg-[#F7F7F8] hover:bg-[#E4E4E7] text-[#141418] text-[13px] font-medium"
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
