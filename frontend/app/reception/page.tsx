"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { StaffShell } from "@/components/StaffShell";
import { ReceptionAppointmentsPanel } from "@/components/reception/ReceptionAppointmentsPanel";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  callToken,
  createReceptionToken,
  createReportToken,
  createRevisitToken,
  createVitalToken,
  deleteToken,
  fetchReceptionDoctors,
  fetchReceptionQueue,
  fetchReceptionSummary,
  holdToken,
  recallToken,
} from "@/lib/store/slices/receptionSlice";
import { addToast } from "@/lib/store/slices/toastSlice";
import { formatTimeOnly } from "@/lib/formatDate";
import {
  formatDoctorName,
  type TokenItem,
  type VisitType,
} from "@/lib/types";

export default function ReceptionPage() {
  const dispatch = useAppDispatch();
  const {
    summary,
    queue,
    appointmentWaitingCount,
    doctors,
    loading,
    submitting,
    actionTokenId,
    error,
  } = useAppSelector((state) => state.reception);
  const tokenVersion = useAppSelector((state) => state.realtime.tokenVersion);

  const [notice, setNotice] = useState<string | null>(null);
  const [vitalModalOpen, setVitalModalOpen] = useState(false);
  const [tokenModalMode, setTokenModalMode] = useState<
    "reception" | "vital" | "doctor" | "report" | "revisit"
  >("reception");
  const [newPatientName, setNewPatientName] = useState("");
  const [newComments, setNewComments] = useState("");
  const [newDoctorId, setNewDoctorId] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [createdVitalToken, setCreatedVitalToken] = useState<TokenItem | null>(
    null,
  );
  const [typeFilter, setTypeFilter] = useState<VisitType | "All">("All");
  const [sourceFilter, setSourceFilter] = useState<"All" | "Kiosk" | "Reception">(
    "All",
  );
  const [activeTab, setActiveTab] = useState<"queue" | "appointments">("queue");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const seenAppointmentIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    void dispatch(fetchReceptionDoctors());
  }, [dispatch]);

  useEffect(() => {
    void dispatch(fetchReceptionSummary());
    void dispatch(fetchReceptionQueue(typeFilter));
  }, [dispatch, typeFilter, tokenVersion]);

  const activeToken = queue.find((t) => t.status === "In Progress") ?? null;
  const allWaitingTokens = queue.filter((t) => t.status !== "In Progress");
  const kioskWaitingCount = allWaitingTokens.filter((t) =>
    t.tokenNumber.toUpperCase().startsWith("KS"),
  ).length;
  const receptionWaitingCount = allWaitingTokens.filter((t) =>
    t.tokenNumber.toUpperCase().startsWith("CR"),
  ).length;
  const waitingTokens = allWaitingTokens.filter((t) => {
    const upper = t.tokenNumber.toUpperCase();
    if (sourceFilter === "Kiosk") return upper.startsWith("KS");
    if (sourceFilter === "Reception") return upper.startsWith("CR");
    return true;
  });
  const waitingCount = summary?.waitingAtReception ?? allWaitingTokens.length;
  const nowCallingNumber =
    summary?.nowCalling ?? (activeToken ? activeToken.tokenNumber : null);
  const sentToVitalsCount = summary?.sentToVitalSigns ?? 0;

  function playAppointmentTone() {
    if (!soundEnabled) return;
    const audio = new Audio("/Notification/mixkit-software-interface-start-2574.wav");
    audio.play().catch(() => {});
  }

  useEffect(() => {
    const currentAppointmentIds = queue
      .filter((t) => t.visitType === "Appointment")
      .map((t) => t.id);

    if (seenAppointmentIdsRef.current === null) {
      seenAppointmentIdsRef.current = new Set(currentAppointmentIds);
      return;
    }

    const hasNewAppointment = currentAppointmentIds.some(
      (id) => !seenAppointmentIdsRef.current?.has(id),
    );
    seenAppointmentIdsRef.current = new Set(currentAppointmentIds);

    if (hasNewAppointment && soundEnabled) {
      const audio = new Audio(
        "/Notification/mixkit-software-interface-start-2574.wav",
      );
      audio.play().catch(() => {});
    }
  }, [queue, soundEnabled]);

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3500);
  }

  function refreshReceptionData() {
    void dispatch(fetchReceptionSummary());
    void dispatch(fetchReceptionQueue(typeFilter));
  }

  async function handleCallToken(token: TokenItem) {
    try {
      const updated = await dispatch(callToken({ id: token.id })).unwrap();
      if (token.visitType === "Appointment") {
        playAppointmentTone();
      }
      showNotice(`Calling token ${updated.tokenNumber} to Reception.`);
      dispatch(
        addToast({
          variant: "success",
          title: "Calling token",
          message: `Token ${updated.tokenNumber} is now in progress.`,
        }),
      );
      refreshReceptionData();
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
      waitingTokens.find((t) => t.status !== "On Hold") ?? waitingTokens[0];
    if (!next) return;
    await handleCallToken(next);
  }

  async function handleRecallToken(token: TokenItem) {
    try {
      await dispatch(recallToken(token.id)).unwrap();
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
      await dispatch(holdToken(token.id)).unwrap();
      showNotice(`Token ${token.tokenNumber} placed on hold.`);
      dispatch(
        addToast({
          variant: "info",
          message: `Token ${token.tokenNumber} placed on hold.`,
        }),
      );
      refreshReceptionData();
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

  async function handleDeleteToken(token: TokenItem) {
    try {
      await dispatch(deleteToken(token.id)).unwrap();
      showNotice(`Token ${token.tokenNumber} removed from queue.`);
      dispatch(
        addToast({
          variant: "success",
          title: "Token removed",
          message: `Token ${token.tokenNumber} removed from queue.`,
        }),
      );
      refreshReceptionData();
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Remove failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not remove token.",
        }),
      );
    }
  }

  async function handleCreateTokenSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!newPatientName.trim()) {
      setFormError("Patient name is required.");
      return;
    }

    if (tokenModalMode === "reception") {
      try {
        const created = await dispatch(
          createReceptionToken({
            patientName: newPatientName.trim(),
            comments: newComments.trim() || undefined,
            visitType: "Walk-in",
          }),
        ).unwrap();
        setCreatedVitalToken(created);
        setNewPatientName("");
        setNewComments("");
        setFormError(null);
        showNotice(`Created reception token ${created.tokenNumber}.`);
        dispatch(
          addToast({
            variant: "success",
            title: "Reception Token created",
            message: `Token ${created.tokenNumber} added to Reception queue.`,
          }),
        );
        refreshReceptionData();
      } catch (errorMessage) {
        const message =
          typeof errorMessage === "string"
            ? errorMessage
            : "Could not create reception token.";
        setFormError(message);
        dispatch(
          addToast({
            variant: "error",
            title: "Create failed",
            message,
          }),
        );
      }
      return;
    }

    if (tokenModalMode === "report") {
      if (!newDoctorId) {
        setFormError("Please select a doctor for the report token.");
        return;
      }

      try {
        const created = await dispatch(
          createReportToken({
            patientName: newPatientName.trim(),
            doctorId: newDoctorId,
            comments: newComments.trim() || undefined,
            visitType: "Walk-in",
          }),
        ).unwrap();
        setCreatedVitalToken(created);
        setNewPatientName("");
        setNewComments("");
        setFormError(null);
        showNotice(
          `Created report token ${created.tokenNumber} for ${created.assignedTo}.`,
        );
        dispatch(
          addToast({
            variant: "success",
            title: "Report Token created",
            message: `Token ${created.tokenNumber} sent to ${created.assignedTo}'s dashboard.`,
          }),
        );
        refreshReceptionData();
      } catch (errorMessage) {
        const message =
          typeof errorMessage === "string"
            ? errorMessage
            : "Could not create report token.";
        setFormError(message);
        dispatch(
          addToast({
            variant: "error",
            title: "Create failed",
            message,
          }),
        );
      }
      return;
    }

    if (tokenModalMode === "revisit") {
      try {
        const created = await dispatch(
          createRevisitToken({
            patientName: newPatientName.trim(),
            comments: newComments.trim() || undefined,
            visitType: "Walk-in",
          }),
        ).unwrap();
        setCreatedVitalToken(created);
        setNewPatientName("");
        setNewComments("");
        setFormError(null);
        showNotice(
          `Created revisit token ${created.tokenNumber} for Vital Signs.`,
        );
        dispatch(
          addToast({
            variant: "success",
            title: "Revisit Token created",
            message: `Token ${created.tokenNumber} sent to Vital Signs.`,
          }),
        );
        refreshReceptionData();
      } catch (errorMessage) {
        const message =
          typeof errorMessage === "string"
            ? errorMessage
            : "Could not create revisit token.";
        setFormError(message);
        dispatch(
          addToast({
            variant: "error",
            title: "Create failed",
            message,
          }),
        );
      }
      return;
    }

    try {
      const selectedDoctorId =
        tokenModalMode === "doctor" && newDoctorId ? newDoctorId : undefined;
      const created = await dispatch(
        createVitalToken({
          patientName: newPatientName.trim(),
          comments: newComments.trim() || undefined,
          visitType: "Walk-in",
          doctorId: selectedDoctorId,
        }),
      ).unwrap();
      setCreatedVitalToken(created);
      setNewPatientName("");
      setNewComments("");
      setFormError(null);
      showNotice(
        selectedDoctorId
          ? `Created doctor token ${created.tokenNumber} for Vital Counter.`
          : `Created vital token ${created.tokenNumber} for Vital Counter.`,
      );
      dispatch(
        addToast({
          variant: "success",
          title: selectedDoctorId
            ? "Doctor Token created"
            : "Vital Token created",
          message: `Token ${created.tokenNumber} sent to Vital Signs.`,
        }),
      );
      refreshReceptionData();
    } catch (errorMessage) {
      const message =
        typeof errorMessage === "string"
          ? errorMessage
          : "Could not create token.";
      setFormError(message);
      dispatch(
        addToast({
          variant: "error",
          title: "Create failed",
          message,
        }),
      );
    }
  }

  return (
    <StaffShell
      title="Receptionist Console"
      subtitle="Call, recall, or hold tokens, assign a doctor, or create a token directly for Vital Signs"
      roleLabel="Receptionist"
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

      {/* Console Mode Switcher: Queue vs Appointments */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white mb-4 print:hidden">
        <button
          type="button"
          onClick={() => setActiveTab("queue")}
          className={`px-4 py-2 rounded-lg text-[13px] font-medium tactile-press ${
            activeTab === "queue"
              ? "bg-[#141418] text-white"
              : "text-[#52525B] hover:text-[#141418]"
          }`}
        >
          Reception Queue
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("appointments")}
          className={`px-4 py-2 rounded-lg text-[13px] font-medium tactile-press ${
            activeTab === "appointments"
              ? "bg-[#0D9488] text-white"
              : "text-[#52525B] hover:text-[#141418]"
          }`}
        >
          Appointments
        </button>
      </div>

      {activeTab === "appointments" ? (
        <ReceptionAppointmentsPanel doctors={doctors} />
      ) : (
        <>

      {/* 3-Up KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4 print:hidden">
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">
            Waiting at Reception
          </div>
          <div className="text-[32px] font-normal text-[#141418] tabular-nums mt-1">
            {waitingCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5">
          <div className="text-[12px] font-medium text-[#71717A]">Now Calling</div>
          <div className="font-mono text-[32px] font-medium text-[#DB2C66] tabular-nums mt-1">
            {nowCallingNumber ?? "—"}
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
                    Issued {formatTimeOnly(activeToken.issuedAt)} • {activeToken.waitMinutes}m wait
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
                <button
                  type="button"
                  disabled={actionTokenId === activeToken.id}
                  onClick={() => void handleDeleteToken(activeToken)}
                  className="py-2.5 px-3 rounded-lg bg-[#FDF2F6] hover:bg-[#FCE7F3] text-[13px] font-medium text-[#BE1F54] tactile-press disabled:opacity-50"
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
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 mb-5">
            <div>
              <h2 className="text-[18px] font-medium text-[#141418]">
                Reception Queue
              </h2>
              <p className="text-[12px] text-[#71717A]">
                Call, recall, or hold tokens — or issue a token for Vital Signs
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                aria-label={soundEnabled ? "Mute notification tone" : "Unmute notification tone"}
                title={soundEnabled ? "Tone: On (click to mute)" : "Tone: Muted (click to unmute)"}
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
                className={`w-9 h-9 inline-flex items-center justify-center rounded-lg tactile-press ${
                  soundEnabled
                    ? "bg-[#F0FDFA] text-[#0F766E]"
                    : "bg-[#F1F1F4] text-[#71717A]"
                }`}
              >
                {soundEnabled ? (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                  </svg>
                ) : (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5" />
                    <path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7" />
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                    <path d="m2 2 20 20" />
                  </svg>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setCreatedVitalToken(null);
                  setTokenModalMode("reception");
                  setNewDoctorId("");
                  setVitalModalOpen(true);
                }}
                className="px-3 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-[13px] font-medium whitespace-nowrap tactile-press"
              >
                + Create Token
              </button>
              <button
                type="button"
                disabled={waitingTokens.length === 0 || Boolean(actionTokenId)}
                onClick={() => void handleCallNext()}
                className="px-3 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium whitespace-nowrap tactile-press disabled:opacity-50"
              >
                Call Next
              </button>
            </div>
          </div>

          {/* Toggle Filters: Visit Type (left) & Token Source (right) */}
          <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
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

            <div
              role="group"
              aria-label="Filter by token source"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F1F1F4]"
            >
              {(
                [
                  { key: "All", label: "All Sources" },
                  { key: "Kiosk", label: `Kiosk (${kioskWaitingCount})` },
                  {
                    key: "Reception",
                    label: `Reception (${receptionWaitingCount})`,
                  },
                ] as const
              ).map(({ key, label }) => {
                const isSelected = sourceFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSourceFilter(key)}
                    className={`px-2.5 py-1 rounded-md text-[12px] font-medium tabular-nums transition-colors duration-150 tactile-press ${
                      isSelected
                        ? "bg-white text-[#141418] shadow-[0_1px_2px_rgba(20,20,24,0.06)]"
                        : "text-[#52525B] hover:text-[#141418]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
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
                {loading && waitingTokens.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center">
                      <div className="flex justify-center">
                        <HeartbeatLoader color="#ec4899" />
                      </div>
                    </td>
                  </tr>
                ) : waitingTokens.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-[13px] text-[#71717A]">
                      {sourceFilter === "All"
                        ? "No patients waiting at Reception."
                        : `No ${sourceFilter} tokens waiting.`}
                    </td>
                  </tr>
                ) : (
                  waitingTokens.map((token) => {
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
                            {formatTimeOnly(token.issuedAt)}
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
                              disabled={actionTokenId === token.id}
                              onClick={() => void handleCallToken(token)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-[12px] font-medium text-white tactile-press disabled:opacity-50"
                            >
                              Call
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

      {/* Create Token Modal */}
      <ModalDialog
        open={vitalModalOpen}
        onClose={() => {
          setVitalModalOpen(false);
          setCreatedVitalToken(null);
        }}
        title={createdVitalToken ? "" : "Create Token"}
        subtitle={
          createdVitalToken
            ? undefined
            : "Enter patient details and select Reception, Vital, Report, Revisit, or a Consulting Doctor"
        }
      >
        {createdVitalToken ? (
          <div className="flex flex-col font-mono text-[#141418] thermal-slip">
            <div className="flex flex-col items-center text-center mb-4">
              <Image
                src="/Starcare_Logo.png"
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
                <span className="font-medium">
                  {(() => {
                    if (
                      tokenModalMode === "doctor" ||
                      tokenModalMode === "report"
                    ) {
                      const slipDoctor = doctors.find(
                        (doc) =>
                          doc.id ===
                          (createdVitalToken.doctorId ?? newDoctorId),
                      );
                      if (slipDoctor) {
                        const displayName = formatDoctorName(slipDoctor);
                        const docLabel = displayName.toLowerCase().startsWith("dr")
                          ? displayName
                          : `Dr. ${displayName}`;
                        return tokenModalMode === "report"
                          ? `Report — ${docLabel}`
                          : docLabel;
                      }
                      return tokenModalMode === "report"
                        ? "Report — Consultation"
                        : "Doctor Consultation";
                    }
                    if (tokenModalMode === "revisit") {
                      return "Revisit — Vital Signs";
                    }
                    return tokenModalMode === "vital"
                      ? "Vital Signs"
                      : "Reception";
                  })()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#71717A]">NEXT STAGE</span>
                <span className="font-medium">
                  {tokenModalMode === "reception"
                    ? "Reception"
                    : tokenModalMode === "report"
                      ? "Consultation"
                      : "Vital Signs"}
                </span>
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
          <form onSubmit={handleCreateTokenSubmit} className="flex flex-col gap-4">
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
              placeholder="Enter reception notes or comments"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>

          <div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setTokenModalMode("reception");
                  setNewDoctorId("");
                }}
                className={`px-3 py-2.5 rounded-lg text-[12px] font-semibold uppercase tracking-wide transition-colors tactile-press ${
                  tokenModalMode === "reception"
                    ? "bg-[#0D9488] text-white ring-2 ring-[#0D9488]/30"
                    : "bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC] hover:bg-[#CFFAFE]"
                }`}
              >
                RECEPTION
              </button>
              <button
                type="button"
                onClick={() => {
                  setTokenModalMode("vital");
                  setNewDoctorId("");
                  setFormError(null);
                }}
                className={`px-3 py-2.5 rounded-lg text-[12px] font-semibold uppercase tracking-wide transition-colors tactile-press ${
                  tokenModalMode === "vital"
                    ? "bg-[#0D9488] text-white ring-2 ring-[#0D9488]/30"
                    : "bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC] hover:bg-[#CFFAFE]"
                }`}
              >
                VITAL
              </button>
              <button
                type="button"
                onClick={() => {
                  setTokenModalMode("report");
                  setNewDoctorId("");
                  setFormError(null);
                }}
                className={`px-3 py-2.5 rounded-lg text-[12px] font-semibold uppercase tracking-wide transition-colors tactile-press ${
                  tokenModalMode === "report"
                    ? "bg-[#0D9488] text-white ring-2 ring-[#0D9488]/30"
                    : "bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC] hover:bg-[#CFFAFE]"
                }`}
              >
                REPORT
              </button>
              <button
                type="button"
                onClick={() => {
                  setTokenModalMode("revisit");
                  setNewDoctorId("");
                  setFormError(null);
                }}
                className={`px-3 py-2.5 rounded-lg text-[12px] font-semibold uppercase tracking-wide transition-colors tactile-press ${
                  tokenModalMode === "revisit"
                    ? "bg-[#0D9488] text-white ring-2 ring-[#0D9488]/30"
                    : "bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC] hover:bg-[#CFFAFE]"
                }`}
              >
                REVISIT
              </button>
              {doctors.map((doc) => {
                const isSelected =
                  tokenModalMode === "doctor" && newDoctorId === doc.id;
                const displayName = formatDoctorName(doc);
                const label = displayName.toLowerCase().startsWith("dr")
                  ? displayName
                  : `Dr. ${displayName}`;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setTokenModalMode("doctor");
                      setNewDoctorId(doc.id);
                    }}
                    title={`${label} — ${doc.specialty} (${doc.room})`}
                    className={`px-3 py-2.5 rounded-lg text-[12px] font-semibold uppercase tracking-wide truncate transition-colors tactile-press ${
                      isSelected
                        ? "bg-[#0D9488] text-white ring-2 ring-[#0D9488]/30"
                        : "bg-[#ECFEFF] text-[#0E7490] border border-[#A5F3FC] hover:bg-[#CFFAFE]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {tokenModalMode === "report" && (
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                Select Doctor
              </label>
              <select
                value={newDoctorId}
                onChange={(e) => {
                  setNewDoctorId(e.target.value);
                  if (formError) setFormError(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
              >
                <option value="">Select a doctor</option>
                {doctors.map((doc) => {
                  const displayName = formatDoctorName(doc);
                  const label = displayName.toLowerCase().startsWith("dr")
                    ? displayName
                    : `Dr. ${displayName}`;
                  const isUnavailable =
                    doc.status === "On Break" || doc.status === "Offline";
                  return (
                    <option
                      key={doc.id}
                      value={doc.id}
                      disabled={isUnavailable}
                    >
                      {label} — {doc.specialty} ({doc.room})
                      {isUnavailable ? ` [${doc.status}]` : ""}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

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
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-[13px] font-medium text-white tactile-press disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create Token"}
            </button>
          </div>
        </form>
        )}
      </ModalDialog>
        </>
      )}
    </StaffShell>
  );
}
