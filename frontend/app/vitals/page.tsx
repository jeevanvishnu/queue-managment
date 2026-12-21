"use client";

import React, { useState } from "react";
import { StaffShell } from "@/components/StaffShell";
import { useClinicStore } from "@/components/ClinicProvider";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusPill } from "@/components/ui/StatusPill";
import { TokenItem } from "@/lib/types";

export default function VitalsPage() {
  const {
    tokens,
    doctors,
    callToken,
    holdToken,
    transferToDoctor,
  } = useClinicStore();

  const [notice, setNotice] = useState<string | null>(null);
  const [transferToken, setTransferToken] = useState<TokenItem | null>(null);
  const [transferDoctorId, setTransferDoctorId] = useState<string>(
    doctors[0]?.id ?? ""
  );

  const vitalsTokens = tokens.filter((t) => t.stage === "Vital Signs");
  const activeToken =
    vitalsTokens.find((t) => t.status === "In Progress") ?? null;
  const waitingTokens = vitalsTokens.filter((t) => t.status !== "In Progress");
  const forwardedCount = tokens.filter(
    (t) => t.stage === "Consultation" || t.stage === "Completed"
  ).length;

  function showNotice(message: string) {
    setNotice(message);
    setTimeout(() => setNotice(null), 3500);
  }

  function handleCallNext() {
    const next =
      waitingTokens.find((t) => t.status !== "On Hold") ?? waitingTokens[0];
    if (!next) return;
    callToken(next.id);
    showNotice(`Calling token ${next.tokenNumber} to Vital Signs.`);
  }

  function handleConfirmTransfer(event: React.FormEvent) {
    event.preventDefault();
    if (!transferToken || !transferDoctorId) return;
    transferToDoctor(transferToken.id, transferDoctorId);
    const doc = doctors.find((d) => d.id === transferDoctorId);
    showNotice(
      `Token ${transferToken.tokenNumber} transferred to ${doc?.name ?? "Doctor"}.`
    );
    setTransferToken(null);
  }

  return (
    <StaffShell
      title="Vital Signs Station"
      subtitle="Call, transfer, recall, or hold tokens, record vital signs, and forward patients to their doctor"
      roleLabel="Vitals Nurse"
    >
      {notice && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#F0FDFA] text-[#0F766E] text-[13px] font-medium">
          {notice}
        </div>
      )}

      {/* 3-Up KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            Waiting for Vitals
          </div>
          <div className="text-[32px] font-normal text-[#141418] tabular-nums mt-1">
            {waitingTokens.length}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">In Progress</div>
          <div className="font-mono text-[32px] font-medium text-[#DB2C66] tabular-nums mt-1">
            {activeToken ? activeToken.tokenNumber : "—"}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            Forwarded to Doctors
          </div>
          <div className="text-[32px] font-normal text-[#0F766E] tabular-nums mt-1">
            {forwardedCount}
          </div>
        </div>
      </div>

      {/* 2-Column Bento Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Active Vitals Station */}
        <section className="lg:col-span-5 bg-white rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[18px] font-medium text-[#141418]">
              Record Vital Signs
            </h2>
            <StatusPill
              label={activeToken ? "In Progress" : "Idle"}
              tone={activeToken ? "info" : "neutral"}
            />
          </div>

          {activeToken ? (
            <div className="p-4 rounded-xl bg-[#F7F7F8] flex items-center justify-between gap-3">
              <div>
                <div className="text-[12px] text-[#71717A]">Token Number</div>
                <div className="font-mono text-[32px] font-semibold text-[#141418] tabular-nums leading-tight">
                  {activeToken.tokenNumber}
                </div>
                <div className="text-[14px] font-medium text-[#141418] mt-1">
                  {activeToken.patientName}
                </div>
                <div className="text-[12px] text-[#71717A] tabular-nums">
                  Issued {activeToken.issuedAt} • {activeToken.assignedTo}
                </div>
              </div>
              <StatusPill label="Triage" tone="warn" />
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-[13px] text-[#71717A] mb-4">
                No patient currently in the Vital Signs bay.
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
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-[18px] font-medium text-[#141418]">
                Vital Signs Queue
              </h2>
              <p className="text-[12px] text-[#71717A]">
                Patients cleared by Reception awaiting vital signs
              </p>
            </div>
            <button
              type="button"
              disabled={waitingTokens.length === 0}
              onClick={handleCallNext}
              className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press disabled:opacity-50"
            >
              Call Next
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[660px]">
              <thead>
                <tr className="text-[12px] font-medium text-[#71717A]">
                  <th className="pb-3 font-medium">Token</th>
                  <th className="pb-3 font-medium">Patient</th>
                  <th className="pb-3 font-medium">Time</th>
                  <th className="pb-3 font-medium">Assigned Doctor</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {waitingTokens.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[13px] text-[#71717A]">
                      No patients waiting for Vital Signs.
                    </td>
                  </tr>
                ) : (
                  waitingTokens.map((token) => (
                    <tr key={token.id}>
                      <td className="py-3.5 pr-3">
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
                      <td className="py-3.5 pr-3 text-[13px] text-[#52525B] tabular-nums">
                        <div className="font-medium text-[#141418]">
                          {token.issuedAt}
                        </div>
                        <div className="text-[11px] text-[#71717A]">
                          {token.waitMinutes}m wait
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 text-[13px] text-[#52525B]">
                        {token.assignedTo}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              callToken(token.id);
                              showNotice(
                                `Calling token ${token.tokenNumber} to Vital Signs.`
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-[12px] font-medium text-white tactile-press"
                          >
                            Call
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTransferDoctorId(
                                token.doctorId ?? doctors[0]?.id ?? ""
                              );
                              setTransferToken(token);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F0FDFA] hover:bg-[#CCFBF1] text-[12px] font-medium text-[#0F766E] tactile-press"
                          >
                            Transfer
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Transfer to Doctor Modal */}
      <ModalDialog
        open={Boolean(transferToken)}
        onClose={() => setTransferToken(null)}
        title="Transfer Token to Doctor"
        subtitle={
          transferToken
            ? `Forward ${transferToken.tokenNumber} directly to a doctor's consultation queue`
            : undefined
        }
      >
        <form onSubmit={handleConfirmTransfer} className="flex flex-col gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              Select Doctor
            </label>
            <select
              value={transferDoctorId}
              onChange={(e) => setTransferDoctorId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
            >
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name} — {doc.specialty} ({doc.room})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setTransferToken(null)}
              className="px-4 py-2 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[13px] font-medium text-[#141418] tactile-press"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-[13px] font-medium text-white tactile-press"
            >
              Confirm Transfer
            </button>
          </div>
        </form>
      </ModalDialog>
    </StaffShell>
  );
}
