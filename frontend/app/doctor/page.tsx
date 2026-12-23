"use client";

import { useEffect, useState } from "react";
import { StaffShell } from "@/components/StaffShell";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  callDoctorToken,
  completeDoctorToken,
  fetchConsoleDoctors,
  fetchDoctorConsole,
  recallDoctorToken,
} from "@/lib/store/slices/doctorConsoleSlice";
import { addToast } from "@/lib/store/slices/toastSlice";
import type { TokenItem } from "@/lib/types";

export default function DoctorConsolePage() {
  const dispatch = useAppDispatch();
  const {
    doctor,
    kpis,
    currentPatient,
    waitingQueue,
    doctors,
    loading,
    completing,
    actionTokenId,
    error,
  } = useAppSelector((state) => state.doctorConsole);
  const authUser = useAppSelector((state) => state.auth.user);
  const tokenVersion = useAppSelector((state) => state.realtime.tokenVersion);
  const doctorVersion = useAppSelector((state) => state.realtime.doctorVersion);

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(() => {
    if (typeof window === "undefined") {
      return "";
    }
    return new URLSearchParams(window.location.search).get("doctorId") ?? "";
  });
  const [doctorIdInput, setDoctorIdInput] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(fetchConsoleDoctors());
  }, [dispatch]);

  const effectiveDoctorId =
    selectedDoctorId || authUser?.linkedDoctorId || doctors[0]?.id || "";

  useEffect(() => {
    if (!effectiveDoctorId) {
      return;
    }
    void dispatch(fetchDoctorConsole(effectiveDoctorId));
  }, [dispatch, effectiveDoctorId, tokenVersion, doctorVersion]);

  const selectedDoctor =
    doctor ?? doctors.find((d) => d.id === effectiveDoctorId) ?? null;

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3000);
  }

  function refreshConsole() {
    if (effectiveDoctorId) {
      void dispatch(fetchDoctorConsole(effectiveDoctorId));
    }
  }

  async function handleCallToken(token: TokenItem) {
    try {
      setNotes("");
      const updated = await dispatch(callDoctorToken(token.id)).unwrap();
      showNotice(
        `Calling token ${updated.tokenNumber} to ${selectedDoctor?.room ?? "room"}.`,
      );
      dispatch(
        addToast({
          variant: "success",
          title: "Calling patient",
          message: `Token ${updated.tokenNumber} called for consultation.`,
        }),
      );
      refreshConsole();
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Call failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not call token.",
        }),
      );
    }
  }

  async function handleCallNext() {
    const next = waitingQueue[0];
    if (!next) return;
    await handleCallToken(next);
  }

  async function handleRecallToken(token: TokenItem) {
    try {
      await dispatch(recallDoctorToken(token.id)).unwrap();
      showNotice(`Recalled token ${token.tokenNumber}.`);
      dispatch(
        addToast({
          variant: "info",
          message: `Recalled token ${token.tokenNumber}.`,
        }),
      );
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Recall failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not recall token.",
        }),
      );
    }
  }

  async function handleComplete() {
    if (!currentPatient) return;
    try {
      const completed = await dispatch(
        completeDoctorToken({
          id: currentPatient.id,
          consultationNotes: notes.trim() || undefined,
        }),
      ).unwrap();
      showNotice(`Token ${completed.tokenNumber} marked as Completed.`);
      dispatch(
        addToast({
          variant: "success",
          title: "Consultation completed",
          message: `Token ${completed.tokenNumber} marked as Completed.`,
        }),
      );
      setNotes("");
      refreshConsole();
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Complete failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not complete consultation.",
        }),
      );
    }
  }

  const myWaitingCount = kpis?.myWaitingQueue ?? waitingQueue.length;
  const currentPatientToken =
    kpis?.currentPatientToken ?? currentPatient?.tokenNumber ?? null;
  const completedTodayCount = kpis?.completedToday ?? 0;

  return (
    <StaffShell
      title="Doctor Consultation Console"
      subtitle="Call patients by token number, review recorded vitals, and mark consultations completed"
      roleLabel="Doctor"
    >
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#FDF2F6] text-[#BE1F54] text-[13px] font-medium">
          {error}
        </div>
      )}

      {notice && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#F0FDFA] text-[#0F766E] text-[13px] font-medium">
          {notice}
        </div>
      )}

      {/* Doctor Selector Bar */}
      <div className="bg-white rounded-2xl p-4 mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <AvatarBadge
            name={selectedDoctor?.name ?? authUser?.name ?? "Doctor"}
            tone="teal"
          />
          <div>
            <div className="text-[14px] font-medium text-[#141418]">
              {selectedDoctor?.name ?? authUser?.name ?? "Select Doctor"}
            </div>
            <div className="text-[12px] text-[#71717A]">
              {selectedDoctor
                ? `${selectedDoctor.specialty} • ${selectedDoctor.room}`
                : "Enter or select your Doctor ID to load your queue"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {doctors.length > 0 ? (
            <>
              <label
                htmlFor="doctor-select"
                className="text-[12px] font-medium text-[#52525B]"
              >
                Active Doctor:
              </label>
              <select
                id="doctor-select"
                value={effectiveDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
              >
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} ({doc.room})
                  </option>
                ))}
              </select>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (doctorIdInput.trim()) {
                  setSelectedDoctorId(doctorIdInput.trim());
                }
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={doctorIdInput}
                onChange={(e) => setDoctorIdInput(e.target.value)}
                placeholder="Doctor ID..."
                aria-label="Doctor ID"
                className="px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] w-44 focus:outline-none focus:border-[#DB2C66]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#141418] text-white text-[12px] font-medium tactile-press"
              >
                Load
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 3-Up KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            My Waiting Queue
          </div>
          <div className="text-[32px] font-normal text-[#141418] tabular-nums mt-1">
            {myWaitingCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            Current Patient Token
          </div>
          <div className="font-mono text-[32px] font-medium text-[#DB2C66] tabular-nums mt-1">
            {currentPatientToken ?? "—"}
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
              label={currentPatient ? "In Progress" : "Ready"}
              tone={currentPatient ? "info" : "positive"}
            />
          </div>

          {currentPatient ? (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-[#F7F7F8] flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[28px] font-semibold text-[#141418] tabular-nums leading-tight">
                    {currentPatient.tokenNumber}
                  </div>
                  <div className="text-[14px] font-medium text-[#141418] mt-0.5">
                    {currentPatient.patientName}
                  </div>
                  <div className="text-[12px] text-[#71717A] tabular-nums">
                    {currentPatient.patientMeta}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium ${
                    currentPatient.visitType === "Walk-in"
                      ? "bg-[#FDF2F6] text-[#BE1F54]"
                      : "bg-[#F0FDFA] text-[#0F766E]"
                  }`}
                >
                  {currentPatient.visitType}
                </span>
              </div>

              {/* Recorded Vitals Summary */}
              <div className="p-3.5 rounded-xl bg-[#F0FDFA]">
                <div className="text-[12px] font-medium text-[#0F766E] mb-2">
                  Recorded Vital Signs
                </div>
                {currentPatient.vitals ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px] tabular-nums">
                    <div>
                      <span className="text-[#71717A] block">BP</span>
                      <span className="font-medium text-[#141418]">
                        {currentPatient.vitals.bp}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#71717A] block">Temp</span>
                      <span className="font-medium text-[#141418]">
                        {currentPatient.vitals.temp}°C
                      </span>
                    </div>
                    <div>
                      <span className="text-[#71717A] block">HR</span>
                      <span className="font-medium text-[#141418]">
                        {currentPatient.vitals.hr} bpm
                      </span>
                    </div>
                    <div>
                      <span className="text-[#71717A] block">SpO2</span>
                      <span className="font-medium text-[#141418]">
                        {currentPatient.vitals.spo2}%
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
                  disabled={actionTokenId === currentPatient.id}
                  onClick={() => void handleRecallToken(currentPatient)}
                  className="py-2.5 px-4 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[13px] font-medium text-[#141418] tactile-press disabled:opacity-50"
                >
                  Recall Token
                </button>
                <button
                  type="button"
                  disabled={completing}
                  onClick={() => void handleComplete()}
                  className="py-2.5 px-4 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-[13px] font-medium tactile-press disabled:opacity-50"
                >
                  {completing ? "Completing..." : "Mark as Completed"}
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
                disabled={waitingQueue.length === 0 || Boolean(actionTokenId)}
                onClick={() => void handleCallNext()}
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
                Patients cleared by Vital Signs waiting for{" "}
                {selectedDoctor?.name ?? "Doctor"}
              </p>
            </div>
            <button
              type="button"
              disabled={
                waitingQueue.length === 0 ||
                Boolean(currentPatient) ||
                Boolean(actionTokenId)
              }
              onClick={() => void handleCallNext()}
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
                {loading && waitingQueue.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[13px] text-[#71717A]">
                      Loading consultation queue...
                    </td>
                  </tr>
                ) : waitingQueue.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[13px] text-[#71717A]">
                      No patients currently waiting for{" "}
                      {selectedDoctor?.name ?? "Doctor"}.
                    </td>
                  </tr>
                ) : (
                  waitingQueue.map((token) => (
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
                          disabled={
                            Boolean(currentPatient) || actionTokenId === token.id
                          }
                          onClick={() => void handleCallToken(token)}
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
