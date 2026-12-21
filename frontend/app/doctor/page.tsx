"use client";

import { useState } from "react";
import { StaffShell } from "@/components/StaffShell";
import { useClinicStore } from "@/components/ClinicProvider";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { StatusPill } from "@/components/ui/StatusPill";

export default function DoctorConsolePage() {
  const { tokens, doctors, callToken, completeConsultation } = useClinicStore();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(
    doctors[0]?.id ?? ""
  );
  const [notes, setNotes] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const selectedDoctor =
    doctors.find((d) => d.id === selectedDoctorId) ?? doctors[0];

  const myConsultTokens = tokens.filter(
    (t) =>
      t.stage === "Consultation" &&
      (t.doctorId === selectedDoctor?.id ||
        t.assignedTo === selectedDoctor?.name)
  );

  const activeToken =
    myConsultTokens.find((t) => t.status === "In Progress") ?? null;
  const waitingTokens = myConsultTokens.filter((t) => t.status !== "In Progress");
  const completedTodayCount = tokens.filter(
    (t) =>
      t.stage === "Completed" &&
      (t.doctorId === selectedDoctor?.id ||
        t.assignedTo === selectedDoctor?.name)
  ).length;

  function showNotice(message: string) {
    setNotice(message);
    setTimeout(() => setNotice(null), 3000);
  }

  function handleCallNext() {
    const next = waitingTokens[0];
    if (!next) return;
    setNotes("");
    callToken(next.id);
    showNotice(`Calling token ${next.tokenNumber} to ${selectedDoctor?.room ?? "room"}.`);
  }

  function handleComplete() {
    if (!activeToken) return;
    completeConsultation(activeToken.id, notes);
    showNotice(`Token ${activeToken.tokenNumber} marked as Completed.`);
    setNotes("");
  }

  return (
    <StaffShell
      title="Doctor Consultation Console"
      subtitle="Call patients by token number, review recorded vitals, and mark consultations completed"
      roleLabel="Doctor"
    >
      {notice && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#F0FDFA] text-[#0F766E] text-[13px] font-medium">
          {notice}
        </div>
      )}

      {/* Doctor Selector Bar */}
      <div className="bg-white rounded-2xl p-4 mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <AvatarBadge name={selectedDoctor?.name ?? "Doctor"} tone="teal" />
          <div>
            <div className="text-[14px] font-medium text-[#141418]">
              {selectedDoctor?.name}
            </div>
            <div className="text-[12px] text-[#71717A]">
              {selectedDoctor?.specialty} • {selectedDoctor?.room}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="doctor-select"
            className="text-[12px] font-medium text-[#52525B]"
          >
            Active Doctor:
          </label>
          <select
            id="doctor-select"
            value={selectedDoctor?.id ?? ""}
            onChange={(e) => setSelectedDoctorId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
          >
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name} ({doc.room})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 3-Up KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            My Waiting Queue
          </div>
          <div className="text-[32px] font-normal text-[#141418] tabular-nums mt-1">
            {waitingTokens.length}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            Current Patient Token
          </div>
          <div className="font-mono text-[32px] font-medium text-[#DB2C66] tabular-nums mt-1">
            {activeToken ? activeToken.tokenNumber : "—"}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            Completed Today
          </div>
          <div className="text-[32px] font-normal text-[#0F766E] tabular-nums mt-1">
            {completedTodayCount}
          </div>
        </div>
      </div>

      {/* 2-Column Bento Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Active Consultation Card */}
        <section className="lg:col-span-5 bg-white rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[18px] font-medium text-[#141418]">
              Active Consultation
            </h2>
            <StatusPill
              label={activeToken ? "In Progress" : "Ready"}
              tone={activeToken ? "info" : "positive"}
            />
          </div>

          {activeToken ? (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-[#F7F7F8] flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[28px] font-semibold text-[#141418] tabular-nums leading-tight">
                    {activeToken.tokenNumber}
                  </div>
                  <div className="text-[14px] font-medium text-[#141418] mt-0.5">
                    {activeToken.patientName}
                  </div>
                  <div className="text-[12px] text-[#71717A] tabular-nums">
                    {activeToken.patientMeta}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium ${
                    activeToken.visitType === "Walk-in"
                      ? "bg-[#FDF2F6] text-[#BE1F54]"
                      : "bg-[#F0FDFA] text-[#0F766E]"
                  }`}
                >
                  {activeToken.visitType}
                </span>
              </div>

              {/* Recorded Vitals Summary */}
              <div className="p-3.5 rounded-xl bg-[#F0FDFA]">
                <div className="text-[12px] font-medium text-[#0F766E] mb-2">
                  Recorded Vital Signs
                </div>
                {activeToken.vitals ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px] tabular-nums">
                    <div>
                      <span className="text-[#71717A] block">BP</span>
                      <span className="font-medium text-[#141418]">
                        {activeToken.vitals.bp}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#71717A] block">Temp</span>
                      <span className="font-medium text-[#141418]">
                        {activeToken.vitals.temp}°C
                      </span>
                    </div>
                    <div>
                      <span className="text-[#71717A] block">HR</span>
                      <span className="font-medium text-[#141418]">
                        {activeToken.vitals.hr} bpm
                      </span>
                    </div>
                    <div>
                      <span className="text-[#71717A] block">SpO2</span>
                      <span className="font-medium text-[#141418]">
                        {activeToken.vitals.spo2}%
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-[12px] text-[#52525B]">
                    Vitals cleared at triage.
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Consultation Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter summary or follow-up instructions..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    showNotice(`Recalled token ${activeToken.tokenNumber}.`)
                  }
                  className="py-2.5 px-4 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[13px] font-medium text-[#141418] tactile-press"
                >
                  Recall Token
                </button>
                <button
                  type="button"
                  onClick={handleComplete}
                  className="py-2.5 px-4 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-[13px] font-medium tactile-press"
                >
                  Mark as Completed
                </button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-[13px] text-[#71717A] mb-4">
                No patient currently in consultation.
              </p>
              <button
                type="button"
                disabled={waitingTokens.length === 0}
                onClick={handleCallNext}
                className="px-5 py-2.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press disabled:opacity-50"
              >
                Call Next Patient
              </button>
            </div>
          )}
        </section>

        {/* Doctor Waiting Queue */}
        <section className="lg:col-span-7 bg-white rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-[18px] font-medium text-[#141418]">
                Assigned Patient Queue
              </h2>
              <p className="text-[12px] text-[#71717A]">
                Patients cleared by Vital Signs waiting for {selectedDoctor?.name}
              </p>
            </div>
            <button
              type="button"
              disabled={waitingTokens.length === 0 || Boolean(activeToken)}
              onClick={handleCallNext}
              className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press disabled:opacity-50"
            >
              Call Next
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="text-[12px] font-medium text-[#71717A]">
                  <th className="pb-3 font-medium">Token</th>
                  <th className="pb-3 font-medium">Patient</th>
                  <th className="pb-3 font-medium">Vitals</th>
                  <th className="pb-3 font-medium">Wait</th>
                  <th className="pb-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {waitingTokens.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[13px] text-[#71717A]">
                      No patients currently waiting for {selectedDoctor?.name}.
                    </td>
                  </tr>
                ) : (
                  waitingTokens.map((token) => (
                    <tr key={token.id}>
                      <td className="py-3.5 pr-3 font-mono text-[13px] font-medium text-[#141418] tabular-nums">
                        {token.tokenNumber}
                      </td>
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          <AvatarBadge
                            name={token.patientName}
                            tone={token.visitType === "Walk-in" ? "primary" : "teal"}
                          />
                          <div>
                            <div className="text-[14px] font-medium text-[#141418]">
                              {token.patientName}
                            </div>
                            <div className="text-[12px] text-[#71717A]">
                              {token.visitType}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <StatusPill
                          label={token.vitals ? "Vitals Recorded" : "Vitals Ready"}
                          tone="positive"
                        />
                      </td>
                      <td className="py-3.5 pr-3 text-[13px] text-[#52525B] tabular-nums">
                        {token.waitMinutes}m
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          disabled={Boolean(activeToken)}
                          onClick={() => {
                            setNotes("");
                            callToken(token.id);
                            showNotice(`Calling token ${token.tokenNumber}.`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[12px] font-medium text-[#141418] tactile-press disabled:opacity-50"
                        >
                          Call
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </StaffShell>
  );
}
