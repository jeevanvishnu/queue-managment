"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { StaffShell } from "@/components/StaffShell";
import { useClinicStore } from "@/components/ClinicProvider";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusPill } from "@/components/ui/StatusPill";
import { TokenItem, VisitType } from "@/lib/types";

export default function ReceptionPage() {
  const {
    tokens,
    doctors,
    callToken,
    holdToken,
    removeToken,
    createVitalToken,
  } = useClinicStore();

  const [notice, setNotice] = useState<string | null>(null);
  const [vitalModalOpen, setVitalModalOpen] = useState(false);
  const [newPatientName, setNewPatientName] = useState("");
  const [newComments, setNewComments] = useState("");
  const [newDoctorId, setNewDoctorId] = useState<string>(doctors[0]?.id ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [createdVitalToken, setCreatedVitalToken] = useState<TokenItem | null>(
    null
  );
  const [typeFilter, setTypeFilter] = useState<VisitType | "All">("All");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const seenAppointmentIdsRef = useRef<Set<string> | null>(null);

  const receptionTokens = tokens.filter((t) => t.stage === "Reception");
  const activeToken =
    receptionTokens.find((t) => t.status === "In Progress") ?? null;
  const waitingTokens = receptionTokens.filter((t) => t.status !== "In Progress");
  const appointmentWaitingCount = waitingTokens.filter(
    (t) => t.visitType === "Appointment"
  ).length;
  const displayedTokens = waitingTokens.filter((t) =>
    typeFilter === "All" ? true : t.visitType === typeFilter
  );
  const sentToVitalsCount = tokens.filter(
    (t) =>
      t.stage === "Vital Signs" ||
      t.stage === "Consultation" ||
      t.stage === "Completed"
  ).length;

  function playAppointmentTone() {
    if (!soundEnabled) return;
    const audio = new Audio("/Notification/mixkit-software-interface-start-2574.wav");
    audio.play().catch(() => {});
  }

  useEffect(() => {
    const currentAppointmentIds = tokens
      .filter((t) => t.stage === "Reception" && t.visitType === "Appointment")
      .map((t) => t.id);

    if (seenAppointmentIdsRef.current === null) {
      seenAppointmentIdsRef.current = new Set(currentAppointmentIds);
      return;
    }

    const hasNewAppointment = currentAppointmentIds.some(
      (id) => !seenAppointmentIdsRef.current?.has(id)
    );
    seenAppointmentIdsRef.current = new Set(currentAppointmentIds);

    if (hasNewAppointment && soundEnabled) {
      const audio = new Audio(
        "/Notification/mixkit-software-interface-start-2574.wav"
      );
      audio.play().catch(() => {});
    }
  }, [tokens, soundEnabled]);

  function showNotice(message: string) {
    setNotice(message);
    setTimeout(() => setNotice(null), 3500);
  }

  function handleCallNext() {
    const pool = displayedTokens.length > 0 ? displayedTokens : waitingTokens;
    const next = pool.find((t) => t.status !== "On Hold") ?? pool[0];
    if (!next) return;
    callToken(next.id);
    if (next.visitType === "Appointment") {
      playAppointmentTone();
    }
    showNotice(`Calling token ${next.tokenNumber} to Reception.`);
  }

  function handleCreateVitalSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!newPatientName.trim()) {
      setFormError("Patient name is required.");
      return;
    }
    const created = createVitalToken({
      patientName: newPatientName,
      mobile: newComments.trim() || "Reception",
      visitType: "Walk-in",
      doctorId: newDoctorId || doctors[0]?.id || "",
    });
    setCreatedVitalToken(created);
    setNewPatientName("");
    setNewComments("");
    setFormError(null);
    showNotice(`Created token ${created.tokenNumber} for Vital Counter.`);
  }

  return (
    <StaffShell
      title="Receptionist Console"
      subtitle="Call, recall, or hold tokens, assign a doctor, or create a token directly for Vital Signs"
      roleLabel="Receptionist"
    >
      {notice && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#F0FDFA] text-[#0F766E] text-[13px] font-medium">
          {notice}
        </div>
      )}

      {/* 3-Up KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4 print:hidden">
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            Waiting at Reception
          </div>
          <div className="text-[32px] font-normal text-[#141418] tabular-nums mt-1">
            {waitingTokens.length}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">Now Calling</div>
          <div className="font-mono text-[32px] font-medium text-[#DB2C66] tabular-nums mt-1">
            {activeToken ? activeToken.tokenNumber : "—"}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            Sent to Vital Signs
          </div>
          <div className="text-[32px] font-normal text-[#0F766E] tabular-nums mt-1">
            {sentToVitalsCount}
          </div>
        </div>
      </div>

      {/* 2-Column Bento Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start print:hidden">
        {/* Active Call Panel */}
        <section className="lg:col-span-5 bg-white rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[18px] font-medium text-[#141418]">
              Active Reception Call
            </h2>
            <StatusPill
              label={activeToken ? "In Progress" : "Idle"}
              tone={activeToken ? "info" : "neutral"}
            />
          </div>

          {activeToken ? (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-[#F7F7F8] flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12px] text-[#71717A]">Token Number</div>
                  <div className="font-mono text-[32px] font-semibold text-[#141418] tabular-nums leading-tight">
                    {activeToken.tokenNumber}
                  </div>
                  <div className="text-[12px] text-[#71717A] tabular-nums mt-1">
                    Issued {activeToken.issuedAt} • {activeToken.waitMinutes}m wait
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

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    showNotice(
                      `Recalled token ${activeToken.tokenNumber} on TV display.`
                    )
                  }
                  className="py-2.5 px-3 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[13px] font-medium text-[#141418] tactile-press"
                >
                  Recall
                </button>
                <button
                  type="button"
                  onClick={() => {
                    holdToken(activeToken.id);
                    showNotice(`Token ${activeToken.tokenNumber} placed on hold.`);
                  }}
                  className="py-2.5 px-3 rounded-lg bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[13px] font-medium text-[#B45309] tactile-press"
                >
                  Hold
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeToken(activeToken.id);
                    showNotice(`Token ${activeToken.tokenNumber} removed from queue.`);
                  }}
                  className="py-2.5 px-3 rounded-lg bg-[#FDF2F6] hover:bg-[#FCE7F3] text-[13px] font-medium text-[#BE1F54] tactile-press"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-[13px] text-[#71717A] mb-4">
                No patient is currently called at Reception.
              </p>
              <button
                type="button"
                disabled={waitingTokens.length === 0}
                onClick={handleCallNext}
                className="px-5 py-2.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press disabled:opacity-50"
              >
                Call Next Token
              </button>
            </div>
          )}
        </section>

        {/* Waiting Queue List */}
        <section className="lg:col-span-7 bg-white rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <h2 className="text-[18px] font-medium text-[#141418]">
                Reception Queue
              </h2>
              <p className="text-[12px] text-[#71717A]">
                Call, recall, or hold tokens — or create a new token for Vital Signs
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const nextState = !soundEnabled;
                  setSoundEnabled(nextState);
                  if (nextState) {
                    const audio = new Audio(
                      "/Notification/mixkit-software-interface-start-2574.wav"
                    );
                    audio.play().catch(() => {});
                  }
                }}
                className={`px-3 py-2 rounded-lg text-[12px] font-medium tactile-press ${
                  soundEnabled
                    ? "bg-[#F0FDFA] text-[#0F766E]"
                    : "bg-[#F1F1F4] text-[#71717A]"
                }`}
              >
                {soundEnabled ? "Tone: On" : "Tone: Muted"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setCreatedVitalToken(null);
                  setVitalModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-[13px] font-medium tactile-press"
              >
                + Create Vital Token
              </button>
              <button
                type="button"
                disabled={waitingTokens.length === 0}
                onClick={handleCallNext}
                className="px-3.5 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press disabled:opacity-50"
              >
                Call Next
              </button>
            </div>
          </div>

          {/* Toggle Filter: All / Appointment / Walk-in */}
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {(["All", "Appointment", "Walk-in"] as const).map((type) => {
              const isSelected = typeFilter === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium tactile-press ${
                    isSelected
                      ? type === "Appointment"
                        ? "bg-[#0D9488] text-white"
                        : "bg-[#141418] text-white"
                      : "bg-[#F1F1F4] text-[#52525B] hover:text-[#141418]"
                  }`}
                >
                  {type === "Appointment"
                    ? `Appointment (${appointmentWaitingCount})`
                    : type}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="text-[12px] font-medium text-[#71717A]">
                  <th className="pb-3 font-medium">Token</th>
                  <th className="pb-3 font-medium">Type</th>
                  <th className="pb-3 font-medium">Time / Wait</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayedTokens.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-[13px] text-[#71717A]">
                      No patients waiting at Reception.
                    </td>
                  </tr>
                ) : (
                  displayedTokens.map((token) => {
                    const isAppointment = token.visitType === "Appointment";
                    return (
                      <tr
                        key={token.id}
                        className={isAppointment ? "bg-[#F0FDFA]" : undefined}
                      >
                        <td
                          className={`py-3.5 pr-3 ${
                            isAppointment
                              ? "pl-3 border-l-2 border-[#0D9488] rounded-l-lg"
                              : ""
                          }`}
                        >
                          <div className="font-mono text-[13px] font-medium text-[#141418] tabular-nums">
                            {token.tokenNumber}
                          </div>
                          {token.status === "On Hold" && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-[#FFFBEB] text-[#B45309] text-[10px] font-medium">
                              On Hold
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pr-3">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium ${
                              isAppointment
                                ? "bg-[#0D9488] text-white"
                                : "bg-[#FDF2F6] text-[#BE1F54]"
                            }`}
                          >
                            {isAppointment && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                            {token.visitType}
                          </span>
                        </td>
                        <td className="py-3.5 pr-3 text-[13px] text-[#52525B] tabular-nums">
                          <div className="font-medium text-[#141418]">
                            {token.issuedAt}
                          </div>
                          <div className="text-[11px] text-[#71717A]">
                            {token.waitMinutes}m wait
                          </div>
                        </td>
                        <td
                          className={`py-3.5 text-right ${
                            isAppointment ? "pr-3 rounded-r-lg" : ""
                          }`}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                callToken(token.id);
                                if (isAppointment) {
                                  playAppointmentTone();
                                }
                                showNotice(`Calling token ${token.tokenNumber}.`);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-[12px] font-medium text-white tactile-press"
                            >
                              Call
                            </button>
                          <button
                            type="button"
                            onClick={() =>
                              showNotice(
                                `Recalled token ${token.tokenNumber} on TV display.`
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[12px] font-medium text-[#141418] tactile-press"
                          >
                            Recall
                          </button>
                          <button
                            type="button"
                            disabled={token.status === "On Hold"}
                            onClick={() => {
                              holdToken(token.id);
                              showNotice(
                                `Token ${token.tokenNumber} placed on hold.`
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[12px] font-medium text-[#B45309] tactile-press disabled:opacity-50"
                          >
                            Hold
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
      </div>

      {/* Create Vital Token Modal */}
      <ModalDialog
        open={vitalModalOpen}
        onClose={() => {
          setVitalModalOpen(false);
          setCreatedVitalToken(null);
        }}
        title={createdVitalToken ? "" : "Create Token for Vital Signs"}
        subtitle={
          createdVitalToken
            ? undefined
            : "Issue a new token and send the patient directly to the Vital Signs queue"
        }
      >
        {createdVitalToken ? (
          <div className="flex flex-col font-mono text-[#141418] thermal-slip">
            <div className="flex flex-col items-center text-center mb-4">
              <Image
                src="/logo.webp"
                alt="Metro Starcare, Dubai, UAE"
                width={150}
                height={64}
                className="h-11 w-auto object-contain mb-2"
              />
              <div className="font-sans text-[16px] font-semibold text-[#141418] tracking-[-0.01em]">
                Metro Starcare
              </div>
              <div className="font-sans text-[12px] text-[#71717A]">
                Dubai, UAE
              </div>
              <div className="font-sans text-[11px] text-[#71717A] tabular-nums mt-0.5">
                Mob: +971 4 222 0000
              </div>
            </div>

            <div className="flex items-center justify-between text-[12px] text-[#52525B] tabular-nums">
              <span>{createdVitalToken.slotDate ?? "Today"}</span>
              <span>Issued: {createdVitalToken.issuedAt}</span>
            </div>

            <div className="my-3 border-t border-dashed border-[#D4D4D8]" />

            <div className="flex flex-col gap-2 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[#71717A]">SERVICE</span>
                <span className="font-medium">Reception</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#71717A]">NEXT STAGE</span>
                <span className="font-medium">Vital Signs</span>
              </div>
            </div>

            <div className="my-3 border-t border-[#141418]/20" />

            <div className="flex items-baseline justify-between py-1">
              <span className="text-[13px] font-semibold">TOKEN NO</span>
              <span className="text-[28px] font-semibold tracking-[-0.02em] text-[#DB2C66] tabular-nums leading-none">
                {createdVitalToken.tokenNumber}
              </span>
            </div>

            <div className="my-3 border-t border-[#141418]/20" />

            <div className="text-center font-sans my-2">
              <div className="text-[14px] font-medium text-[#141418]">
                Thank you for waiting
              </div>
              <p className="text-[12px] text-[#52525B] mt-0.5">
                Please wait in the lounge &amp; keep for your record.
              </p>
            </div>

            <div className="my-3 border-t border-dashed border-[#D4D4D8]" />

            <div className="text-center font-sans text-[11px] text-[#71717A] leading-relaxed mb-4">
              <div>Metro Starcare, Dubai, UAE</div>
              <div>www.metrostarcare.ae • info@metrostarcare.ae</div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full py-2.5 px-4 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white font-sans text-[13px] font-medium tactile-press"
              >
                Print
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateVitalSubmit} className="flex flex-col gap-4">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#FDF2F6] text-[#BE1F54] text-[13px] font-medium">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Patient Name
            </label>
            <input
              type="text"
              value={newPatientName}
              onChange={(e) => setNewPatientName(e.target.value)}
              placeholder="Enter patient name"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Comments
            </label>
            <textarea
              rows={3}
              value={newComments}
              onChange={(e) => setNewComments(e.target.value)}
              placeholder="Add any reception notes or comments..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Assign Consulting Doctor
            </label>
            <select
              value={newDoctorId}
              onChange={(e) => setNewDoctorId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
            >
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name} — {doc.specialty} ({doc.room})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E4E4E7]">
            <button
              type="button"
              onClick={() => setVitalModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[13px] font-medium text-[#141418] tactile-press"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-[13px] font-medium text-white tactile-press"
            >
              Create & Send to Vitals
            </button>
          </div>
        </form>
        )}
      </ModalDialog>
    </StaffShell>
  );
}
