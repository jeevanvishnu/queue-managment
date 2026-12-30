"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { StaffShell } from "@/components/StaffShell";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { SoundToggleButton } from "@/components/ui/SoundToggleButton";
import { type PillTone, StatusPill } from "@/components/ui/StatusPill";
import { useQueueAlertSound } from "@/lib/hooks/useQueueAlertSound";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  callDoctorToken,
  completeDoctorToken,
  fetchConsoleDoctors,
  fetchDoctorConsole,
  recallDoctorToken,
  updateDoctorConsoleStatus,
} from "@/lib/store/slices/doctorConsoleSlice";
import { addToast } from "@/lib/store/slices/toastSlice";
import {
  type DoctorAvailability,
  formatDoctorName,
  formatUserName,
  type TokenItem,
} from "@/lib/types";

const DOCTOR_STATUS_OPTIONS: DoctorAvailability[] = [
  "Available",
  "In Consultation",
  "On Break",
  "Offline",
];

function getDoctorStatusTone(status: DoctorAvailability): PillTone {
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

function isReportToken(tokenNumber: string): boolean {
  return tokenNumber.toUpperCase().startsWith("RP");
}

function isRevisitToken(tokenNumber: string): boolean {
  return tokenNumber.toUpperCase().startsWith("RV");
}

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
    updatingStatus,
    actionTokenId,
    error,
  } = useAppSelector((state) => state.doctorConsole);
  const authUser = useAppSelector((state) => state.auth.user);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const tokenVersion = useAppSelector((state) => state.realtime.tokenVersion);
  const doctorVersion = useAppSelector((state) => state.realtime.doctorVersion);
  const wsConnected = useAppSelector((state) => state.app.wsConnected);

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(() => {
    if (typeof window === "undefined") {
      return "";
    }
    return new URLSearchParams(window.location.search).get("doctorId") ?? "";
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [queueFilter, setQueueFilter] = useState<
    "All" | "Consultation" | "Report"
  >("All");

  const isReportOrRevisitMatch = useCallback(
    (token: TokenItem) =>
      isReportToken(token.tokenNumber) || isRevisitToken(token.tokenNumber),
    [],
  );

  useEffect(() => {
    void dispatch(fetchConsoleDoctors());
  }, [dispatch, tokenVersion, doctorVersion]);

  const effectiveDoctorId =
    selectedDoctorId || authUser?.linkedDoctorId || doctors[0]?.id || "";

  const { soundEnabled, toggleSound } = useQueueAlertSound(
    waitingQueue,
    isReportOrRevisitMatch,
    effectiveDoctorId,
  );

  useEffect(() => {
    if (!effectiveDoctorId) {
      return;
    }
    void dispatch(fetchDoctorConsole(effectiveDoctorId));
  }, [dispatch, effectiveDoctorId, tokenVersion, doctorVersion]);

  useEffect(() => {
    if (!effectiveDoctorId) {
      return;
    }

    function handleRefreshOnFocus() {
      if (document.visibilityState === "visible") {
        void dispatch(fetchConsoleDoctors());
        void dispatch(fetchDoctorConsole(effectiveDoctorId));
      }
    }

    window.addEventListener("focus", handleRefreshOnFocus);
    document.addEventListener("visibilitychange", handleRefreshOnFocus);

    const intervalId = wsConnected
      ? null
      : window.setInterval(() => {
          void dispatch(fetchConsoleDoctors());
          void dispatch(fetchDoctorConsole(effectiveDoctorId));
        }, 5000);

    return () => {
      window.removeEventListener("focus", handleRefreshOnFocus);
      document.removeEventListener("visibilitychange", handleRefreshOnFocus);
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [dispatch, effectiveDoctorId, wsConnected]);

  const selectedDoctor =
    doctor ?? doctors.find((d) => d.id === effectiveDoctorId) ?? null;

  const hasManageDoctorsPermission =
    authUser?.role === "Admin" ||
    permissions.some((perm) => perm.id === "perm-5" && perm.enabled);
  const hasOwnStatusPermission = permissions.some(
    (perm) => perm.id === "perm-7" && perm.enabled,
  );
  const isOwnDoctorProfile =
    Boolean(selectedDoctor) &&
    (selectedDoctor?.id === authUser?.linkedDoctorId ||
      (Boolean(authUser?.id) &&
        selectedDoctor?.linkedUserId === authUser?.id));
  const canUpdateStatus =
    Boolean(selectedDoctor) &&
    (hasManageDoctorsPermission ||
      (hasOwnStatusPermission && isOwnDoctorProfile));

  async function handleStatusChange(nextStatus: DoctorAvailability) {
    if (!selectedDoctor || nextStatus === selectedDoctor.status) {
      return;
    }

    await toast.promise(
      dispatch(
        updateDoctorConsoleStatus({
          id: selectedDoctor.id,
          status: nextStatus,
        }),
      ).unwrap(),
      {
        loading: "Updating availability status...",
        success: (updated) => `Status updated to ${updated.status}`,
        error: (err) =>
          typeof err === "string"
            ? err
            : "Could not update status. Please try again.",
      },
    );
  }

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

  const consultationWaitingTokens = waitingQueue.filter(
    (token) => !isReportToken(token.tokenNumber),
  );
  const reportWaitingTokens = waitingQueue.filter((token) =>
    isReportToken(token.tokenNumber),
  );
  const filteredWaitingQueue =
    queueFilter === "Consultation"
      ? consultationWaitingTokens
      : queueFilter === "Report"
        ? reportWaitingTokens
        : waitingQueue;

  async function handleCallNext() {
    const next = filteredWaitingQueue[0];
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
            name={
              selectedDoctor
                ? formatDoctorName(selectedDoctor)
                : (authUser ? formatUserName(authUser) : "Doctor")
            }
            tone="teal"
          />
          <div>
            <div className="text-[14px] font-medium text-[#141418]">
              {selectedDoctor
                ? formatDoctorName(selectedDoctor)
                : (authUser ? formatUserName(authUser) : "Doctor")}
            </div>
            <div className="text-[12px] text-[#71717A]">
              {selectedDoctor
                ? `${selectedDoctor.specialty} • ${selectedDoctor.room}`
                : "Loading doctor profile..."}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasManageDoctorsPermission && doctors.length > 0 && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="doctor-switcher-select"
                className="text-[12px] font-medium text-[#52525B]"
              >
                Doctor:
              </label>
              <select
                id="doctor-switcher-select"
                aria-label="Switch doctor console"
                value={effectiveDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
              >
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {formatDoctorName(doc)} ({doc.room})
                    {typeof doc.queueLoad === "number"
                      ? ` — ${doc.queueLoad} waiting`
                      : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedDoctor && (
            <div className="flex items-center gap-2">
              <StatusPill
                label={selectedDoctor.status}
                tone={getDoctorStatusTone(selectedDoctor.status)}
              />
              {canUpdateStatus && (
                <>
                  <label
                    htmlFor="doctor-status-select"
                    className="text-[12px] font-medium text-[#52525B]"
                  >
                    My Status:
                  </label>
                  <select
                    id="doctor-status-select"
                    aria-label="Update availability status"
                    value={selectedDoctor.status}
                    disabled={updatingStatus}
                    onChange={(e) =>
                      void handleStatusChange(
                        e.target.value as DoctorAvailability,
                      )
                    }
                    className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66] disabled:opacity-50"
                  >
                    {DOCTOR_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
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
                  <div className="flex items-center gap-2">
                    <div className="font-mono text-[28px] font-semibold text-[#141418] tabular-nums leading-tight">
                      {currentPatient.tokenNumber}
                    </div>
                    {isReportToken(currentPatient.tokenNumber) && (
                      <StatusPill label="Report" tone="info" />
                    )}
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
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[18px] font-medium text-[#141418]">
                Assigned Patient Queue
              </h2>
              <p className="text-[12px] text-[#71717A]">
                Consultation and Report patients waiting for{" "}
                {selectedDoctor ? formatDoctorName(selectedDoctor) : "Doctor"}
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
                  filteredWaitingQueue.length === 0 ||
                  Boolean(currentPatient) ||
                  Boolean(actionTokenId)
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
                { key: "All", label: `All (${waitingQueue.length})` },
                {
                  key: "Consultation",
                  label: `Consultation (${consultationWaitingTokens.length})`,
                },
                {
                  key: "Report",
                  label: `Report (${reportWaitingTokens.length})`,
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
                      ? tab.key === "Report"
                        ? "bg-[#1D4ED8] text-white"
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
            <table className="w-full text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="text-[12px] font-medium text-[#71717A]">
                  <th className="pb-3 font-medium">Token</th>
                  <th className="pb-3 font-medium">Patient</th>
                  <th className="pb-3 font-medium">Type</th>
                  <th className="pb-3 font-medium">Wait</th>
                  <th className="pb-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading && waitingQueue.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center">
                      <div className="flex justify-center">
                        <HeartbeatLoader color="#ec4899" />
                      </div>
                    </td>
                  </tr>
                ) : filteredWaitingQueue.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[13px] text-[#71717A]">
                      {queueFilter === "Report"
                        ? "No report patients currently waiting."
                        : queueFilter === "Consultation"
                          ? "No consultation patients currently waiting."
                          : `No patients currently waiting for ${
                              selectedDoctor
                                ? formatDoctorName(selectedDoctor)
                                : "Doctor"
                            }.`}
                    </td>
                  </tr>
                ) : (
                  filteredWaitingQueue.map((token) => {
                    const isReport = isReportToken(token.tokenNumber);
                    const isRevisit = isRevisitToken(token.tokenNumber);
                    return (
                    <tr
                      key={token.id}
                      className={
                        isReport
                          ? "bg-[#EFF6FF]/70 border-l-4 border-[#1D4ED8]"
                          : isRevisit
                            ? "bg-[#FFFBEB]/80 border-l-4 border-[#D97706]"
                            : undefined
                      }
                    >
                      <td className="py-3.5 pr-3 pl-2 font-mono text-[13px] font-medium tabular-nums">
                        {isReport ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#DBEAFE] text-[#1D4ED8] font-semibold">
                            {token.tokenNumber}
                          </span>
                        ) : isRevisit ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#B45309] font-semibold">
                            {token.tokenNumber}
                          </span>
                        ) : (
                          <span className="text-[#141418]">
                            {token.tokenNumber}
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
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <StatusPill
                            label={isReport ? "Report" : "Vitals Ready"}
                            tone={isReport ? "info" : "positive"}
                          />
                          {isRevisit && (
                            <StatusPill label="Revisit" tone="warn" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 text-[13px] text-[#52525B] tabular-nums">
                        {token.waitMinutes}m
                      </td>
                      <td className="py-3.5 text-right pr-2">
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
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </StaffShell>
  );
}
