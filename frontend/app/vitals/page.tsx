"use client";

import React, { useCallback, useEffect, useState } from "react";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { StaffShell } from "@/components/StaffShell";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { SoundToggleButton } from "@/components/ui/SoundToggleButton";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatTimeOnly } from "@/lib/formatDate";
import { useQueueAlertSound } from "@/lib/hooks/useQueueAlertSound";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { addToast } from "@/lib/store/slices/toastSlice";
import {
  callVitalsToken,
  fetchVitalsDoctors,
  fetchVitalsQueue,
  fetchVitalsSummary,
  holdVitalsToken,
  recallVitalsToken,
  transferVitalsToken,
} from "@/lib/store/slices/vitalsSlice";
import { formatDoctorName, type TokenItem } from "@/lib/types";

function isDoctorAvailableForTransfer(status: string): boolean {
  return status !== "On Break" && status !== "Offline";
}

function isRevisitToken(tokenNumber: string): boolean {
  return tokenNumber.toUpperCase().startsWith("RV");
}

export default function VitalsPage() {
  const dispatch = useAppDispatch();
  const {
    summary,
    queue,
    doctors,
    loading,
    transferring,
    actionTokenId,
    error,
  } = useAppSelector((state) => state.vitals);
  const tokenVersion = useAppSelector((state) => state.realtime.tokenVersion);
  const doctorVersion = useAppSelector((state) => state.realtime.doctorVersion);
  const wsConnected = useAppSelector((state) => state.app.wsConnected);

  const [notice, setNotice] = useState<string | null>(null);
  const [transferToken, setTransferToken] = useState<TokenItem | null>(null);
  const [transferDoctorId, setTransferDoctorId] = useState<string | null>(null);
  const [queueFilter, setQueueFilter] = useState<
    "All" | "Standard" | "Revisit"
  >("All");

  useEffect(() => {
    void dispatch(fetchVitalsDoctors());
  }, [dispatch, doctorVersion]);

  useEffect(() => {
    void dispatch(fetchVitalsSummary());
    void dispatch(fetchVitalsQueue());
  }, [dispatch, tokenVersion]);

  useEffect(() => {
    function handleRefreshOnFocus() {
      if (document.visibilityState === "visible") {
        void dispatch(fetchVitalsSummary());
        void dispatch(fetchVitalsQueue());
      }
    }

    window.addEventListener("focus", handleRefreshOnFocus);
    document.addEventListener("visibilitychange", handleRefreshOnFocus);

    const intervalId = wsConnected
      ? null
      : window.setInterval(() => {
          void dispatch(fetchVitalsSummary());
          void dispatch(fetchVitalsQueue());
        }, 5000);

    return () => {
      window.removeEventListener("focus", handleRefreshOnFocus);
      document.removeEventListener("visibilitychange", handleRefreshOnFocus);
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [dispatch, wsConnected]);

  const activeToken = queue.find((t) => t.status === "In Progress") ?? null;
  const waitingTokens = queue.filter((t) => t.status !== "In Progress");
  const standardWaitingTokens = waitingTokens.filter(
    (t) => !isRevisitToken(t.tokenNumber),
  );
  const revisitWaitingTokens = waitingTokens.filter((t) =>
    isRevisitToken(t.tokenNumber),
  );
  const filteredWaitingTokens =
    queueFilter === "Standard"
      ? standardWaitingTokens
      : queueFilter === "Revisit"
        ? revisitWaitingTokens
        : waitingTokens;
  const isRevisitMatch = useCallback(
    (token: TokenItem) => isRevisitToken(token.tokenNumber),
    [],
  );
  const { soundEnabled, toggleSound } = useQueueAlertSound(
    waitingTokens,
    isRevisitMatch,
  );
  const waitingCount = summary?.waitingForVitals ?? waitingTokens.length;
  const inProgressNumber =
    summary?.inProgress ?? (activeToken ? activeToken.tokenNumber : null);
  const forwardedCount = summary?.forwardedToDoctors ?? 0;

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3500);
  }

  function refreshVitalsData() {
    void dispatch(fetchVitalsSummary());
    void dispatch(fetchVitalsQueue());
  }

  async function handleCallToken(token: TokenItem) {
    try {
      const updated = await dispatch(
        callVitalsToken({ id: token.id }),
      ).unwrap();
      showNotice(`Calling token ${updated.tokenNumber} to Vital Signs.`);
      dispatch(
        addToast({
          variant: "success",
          title: "Calling token",
          message: `Token ${updated.tokenNumber} called to Vital Signs.`,
        }),
      );
      refreshVitalsData();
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
    const next =
      filteredWaitingTokens.find((t) => t.status !== "On Hold") ??
      filteredWaitingTokens[0];
    if (!next) return;
    await handleCallToken(next);
  }

  async function handleRecallToken(token: TokenItem) {
    try {
      await dispatch(recallVitalsToken(token.id)).unwrap();
      showNotice(`Recalled token ${token.tokenNumber} on TV display.`);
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

  async function handleHoldToken(token: TokenItem) {
    try {
      await dispatch(holdVitalsToken(token.id)).unwrap();
      showNotice(`Token ${token.tokenNumber} placed on hold.`);
      dispatch(
        addToast({
          variant: "info",
          message: `Token ${token.tokenNumber} placed on hold.`,
        }),
      );
      refreshVitalsData();
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Hold failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not place token on hold.",
        }),
      );
    }
  }

  const availableDoctors = doctors.filter((doc) =>
    isDoctorAvailableForTransfer(doc.status),
  );
  const preselectedDoctor = transferToken?.doctorId
    ? doctors.find((d) => d.id === transferToken.doctorId)
    : null;
  const fallbackTransferDoctorId =
    preselectedDoctor && isDoctorAvailableForTransfer(preselectedDoctor.status)
      ? preselectedDoctor.id
      : (availableDoctors[0]?.id ?? "");
  const effectiveTransferDoctorId =
    transferDoctorId !== null ? transferDoctorId : fallbackTransferDoctorId;
  const selectedTransferDoctor =
    doctors.find((doc) => doc.id === effectiveTransferDoctorId) ?? null;
  const isSelectedDoctorUnavailable =
    selectedTransferDoctor !== null &&
    !isDoctorAvailableForTransfer(selectedTransferDoctor.status);

  function handleOpenTransfer(token: TokenItem) {
    void dispatch(fetchVitalsDoctors());
    setTransferDoctorId(null);
    setTransferToken(token);
  }

  async function handleConfirmTransfer(event: React.FormEvent) {
    event.preventDefault();
    if (!transferToken || !effectiveTransferDoctorId.trim()) return;

    try {
      const updated = await dispatch(
        transferVitalsToken({
          id: transferToken.id,
          doctorId: effectiveTransferDoctorId.trim(),
        }),
      ).unwrap();
      const doc = doctors.find(
        (d) => d.id === effectiveTransferDoctorId.trim(),
      );
      showNotice(
        `Token ${updated.tokenNumber} transferred to ${doc ? formatDoctorName(doc) : "Doctor"}.`,
      );
      dispatch(
        addToast({
          variant: "success",
          title: "Transferred to Doctor",
          message: `${updated.tokenNumber} forwarded to ${doc ? formatDoctorName(doc) : "Consultation"}.`,
        }),
      );
      setTransferToken(null);
      refreshVitalsData();
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Transfer failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not transfer token.",
        }),
      );
    }
  }

  return (
    <StaffShell
      title="Vital Signs Station"
      subtitle="Call, transfer, recall, or hold tokens, record vital signs, and forward patients to their doctor"
      roleLabel="Vitals Nurse"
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

      {/* 3-Up KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            Waiting for Vitals
          </div>
          <div className="text-[32px] font-normal text-[#141418] tabular-nums mt-1">
            {waitingCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">In Progress</div>
          <div className="font-mono text-[32px] font-medium text-[#DB2C66] tabular-nums mt-1">
            {inProgressNumber ?? "—"}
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
            <div className="flex flex-col gap-4">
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
                    Issued {formatTimeOnly(activeToken.issuedAt)} • {activeToken.assignedTo}
                  </div>
                </div>
                <StatusPill label="Triage" tone="warn" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenTransfer(activeToken)}
                  className="py-2.5 px-3 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-[13px] font-medium text-white tactile-press"
                >
                  Transfer
                </button>
                <button
                  type="button"
                  disabled={actionTokenId === activeToken.id}
                  onClick={() => void handleRecallToken(activeToken)}
                  className="py-2.5 px-3 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[13px] font-medium text-[#141418] tactile-press disabled:opacity-50"
                >
                  Recall
                </button>
                <button
                  type="button"
                  disabled={actionTokenId === activeToken.id}
                  onClick={() => void handleHoldToken(activeToken)}
                  className="py-2.5 px-3 rounded-lg bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[13px] font-medium text-[#B45309] tactile-press disabled:opacity-50"
                >
                  Hold
                </button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-[13px] text-[#71717A] mb-4">
                No patient currently in the Vital Signs bay.
              </p>
              <button
                type="button"
                disabled={waitingTokens.length === 0 || Boolean(actionTokenId)}
                onClick={() => void handleCallNext()}
                className="px-5 py-2.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press disabled:opacity-50"
              >
                Call Next Token
              </button>
            </div>
          )}
        </section>

        {/* Waiting Queue List */}
        <section className="lg:col-span-7 bg-white rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[18px] font-medium text-[#141418]">
                Vital Signs Queue
              </h2>
              <p className="text-[12px] text-[#71717A]">
                Patients cleared by Reception awaiting vital signs
              </p>
            </div>
            <div className="flex items-center gap-2">
              <SoundToggleButton
                soundEnabled={soundEnabled}
                onToggle={toggleSound}
              />
              <button
                type="button"
                disabled={
                  filteredWaitingTokens.length === 0 || Boolean(actionTokenId)
                }
                onClick={() => void handleCallNext()}
                className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press disabled:opacity-50"
              >
                Call Next
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap mb-4">
            {(
              [
                { key: "All", label: `All (${waitingTokens.length})` },
                {
                  key: "Standard",
                  label: `Vitals (${standardWaitingTokens.length})`,
                },
                {
                  key: "Revisit",
                  label: `Revisit (${revisitWaitingTokens.length})`,
                },
              ] as const
            ).map((tab) => {
              const isSelected = queueFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setQueueFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors tactile-press ${
                    isSelected
                      ? tab.key === "Revisit"
                        ? "bg-[#D97706] text-white"
                        : "bg-[#141418] text-white"
                      : "bg-[#F4F4F5] text-[#52525B] hover:bg-[#E4E4E7]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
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
                {loading && waitingTokens.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center">
                      <div className="flex justify-center">
                        <HeartbeatLoader color="#ec4899" />
                      </div>
                    </td>
                  </tr>
                ) : filteredWaitingTokens.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[13px] text-[#71717A]">
                      {queueFilter === "Revisit"
                        ? "No revisit patients waiting for Vital Signs."
                        : queueFilter === "Standard"
                          ? "No vitals patients waiting for Vital Signs."
                          : "No patients waiting for Vital Signs."}
                    </td>
                  </tr>
                ) : (
                  filteredWaitingTokens.map((token) => {
                    const isRevisit = isRevisitToken(token.tokenNumber);
                    return (
                    <tr
                      key={token.id}
                      className={
                        isRevisit
                          ? "bg-[#FFFBEB]/80 border-l-4 border-[#D97706]"
                          : undefined
                      }
                    >
                      <td className="py-3.5 pr-3 pl-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`font-mono text-[13px] tabular-nums ${
                              isRevisit
                                ? "inline-flex items-center px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#B45309] font-semibold"
                                : "font-medium text-[#141418]"
                            }`}
                          >
                            {token.tokenNumber}
                          </span>
                          {isRevisit && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] text-[10px] font-semibold uppercase tracking-wide">
                              Revisit
                            </span>
                          )}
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
                          {formatTimeOnly(token.issuedAt)}
                        </div>
                        <div className="text-[11px] text-[#71717A]">
                          {token.waitMinutes}m wait
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 text-[13px] text-[#52525B]">
                        {token.assignedTo}
                      </td>
                      <td className="py-3.5 text-right pr-2">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={actionTokenId === token.id}
                            onClick={() => void handleCallToken(token)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-[12px] font-medium text-white tactile-press disabled:opacity-50"
                          >
                            Call
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenTransfer(token)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F0FDFA] hover:bg-[#CCFBF1] text-[12px] font-medium text-[#0F766E] tactile-press"
                          >
                            Transfer
                          </button>
                          <button
                            type="button"
                            disabled={actionTokenId === token.id}
                            onClick={() => void handleRecallToken(token)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[12px] font-medium text-[#141418] tactile-press disabled:opacity-50"
                          >
                            Recall
                          </button>
                          <button
                            type="button"
                            disabled={token.status === "On Hold" || actionTokenId === token.id}
                            onClick={() => void handleHoldToken(token)}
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
          {transferToken?.doctorId && (() => {
            const requestedDoc = doctors.find(
              (doc) => doc.id === transferToken.doctorId,
            );
            if (!requestedDoc) {
              return null;
            }
            const isUnavailable = !isDoctorAvailableForTransfer(
              requestedDoc.status,
            );
            return (
              <div
                className={`px-3.5 py-2.5 rounded-lg text-[12px] font-medium flex items-center justify-between gap-2 ${
                  isUnavailable
                    ? "bg-[#FDF2F6] text-[#BE1F54] border border-[#FBCFE8]"
                    : "bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]"
                }`}
              >
                <span>
                  Assigned Doctor:{" "}
                  <strong>{formatDoctorName(requestedDoc)}</strong> (
                  {requestedDoc.room})
                </span>
                {isUnavailable && (
                  <span className="text-[11px] font-semibold uppercase">
                    {requestedDoc.status}
                  </span>
                )}
              </div>
            );
          })()}
          <div>
            <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
              {doctors.length > 0 ? "Select Doctor" : "Doctor ID"}
            </label>
            {doctors.length > 0 ? (
              <>
                <select
                  value={effectiveTransferDoctorId}
                  onChange={(e) => setTransferDoctorId(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-lg border text-[14px] text-[#141418] focus:outline-none ${
                    transferToken?.doctorId &&
                    effectiveTransferDoctorId === transferToken.doctorId
                      ? "border-[#0D9488] ring-2 ring-[#0D9488]/20 bg-[#F0FDFA]/60 focus:border-[#0D9488]"
                      : "border-[#E4E4E7] bg-white focus:border-[#DB2C66]"
                  }`}
                >
                  <option value="">Select a doctor...</option>
                  {doctors.map((doc) => {
                    const isUnavailable = !isDoctorAvailableForTransfer(
                      doc.status,
                    );
                    const isRequested = transferToken?.doctorId === doc.id;
                    return (
                      <option
                        key={doc.id}
                        value={doc.id}
                        disabled={isUnavailable}
                      >
                        {formatDoctorName(doc)} — {doc.specialty} ({doc.room})
                        {isRequested ? " ★ Assigned" : ""}
                        {isUnavailable ? ` [${doc.status}]` : ""}
                      </option>
                    );
                  })}
                </select>
                {availableDoctors.length === 0 && (
                  <p className="mt-1.5 text-[12px] text-[#BE1F54]">
                    All doctors are currently On Break or Offline.
                  </p>
                )}
              </>
            ) : (
              <input
                type="text"
                value={effectiveTransferDoctorId}
                onChange={(e) => setTransferDoctorId(e.target.value)}
                placeholder="Enter Doctor ID"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
              />
            )}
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
              disabled={
                !effectiveTransferDoctorId.trim() ||
                transferring ||
                isSelectedDoctorUnavailable
              }
              className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-[13px] font-medium text-white tactile-press disabled:opacity-50"
            >
              {transferring ? "Transferring..." : "Confirm Transfer"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </StaffShell>
  );
}
