"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { BottlenecksCard } from "@/components/dashboard/BottlenecksCard";
import { StageSnapshotCard } from "@/components/dashboard/StageSnapshotCard";
import { KpiBentoCard } from "@/components/ui/KpiBentoCard";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  type DashboardPeriod,
  fetchBottlenecks,
  fetchSummary,
  fetchTokens,
  updateTokenStage,
} from "@/lib/store/slices/dashboardSlice";
import { addToast } from "@/lib/store/slices/toastSlice";
import type { TokenStage, VisitType } from "@/lib/types";

const PERIOD_OPTIONS: Array<{
  value: DashboardPeriod;
  label: string;
  kpiTitle: string;
  comparisonLabel: string;
}> = [
  {
    value: "today",
    label: "Today",
    kpiTitle: "Total Tokens Today",
    comparisonLabel: "vs. yesterday",
  },
  {
    value: "weekly",
    label: "Weekly",
    kpiTitle: "Total Tokens (Weekly)",
    comparisonLabel: "vs. prev 7 days",
  },
  {
    value: "monthly",
    label: "Monthly",
    kpiTitle: "Total Tokens (Monthly)",
    comparisonLabel: "vs. prev 30 days",
  },
];

export default function AdminDashboardPage() {
  const dispatch = useAppDispatch();
  const { summary, tokens, bottlenecks, loading, updatingTokenId, error } =
    useAppSelector((state) => state.dashboard);
  const wsConnected = useAppSelector((state) => state.app.wsConnected);
  const tokenVersion = useAppSelector((state) => state.realtime.tokenVersion);
  const doctorVersion = useAppSelector((state) => state.realtime.doctorVersion);

  const [selectedPeriod, setSelectedPeriod] = useState<DashboardPeriod>("today");
  const [selectedStage, setSelectedStage] = useState<TokenStage | "All">("All");
  const [selectedVisitType, setSelectedVisitType] = useState<VisitType | "All">("All");
  const [selectedBottleneck, setSelectedBottleneck] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(fetchSummary(selectedPeriod));
    void dispatch(fetchBottlenecks(selectedPeriod));
  }, [dispatch, selectedPeriod, tokenVersion, doctorVersion]);

  useEffect(() => {
    void dispatch(
      fetchTokens({
        period: selectedPeriod,
        stage: selectedStage,
        visitType: selectedVisitType,
      }),
    );
  }, [dispatch, selectedPeriod, selectedStage, selectedVisitType, tokenVersion]);

  function handleSelectBottleneck(filterValue: string) {
    setSelectedBottleneck((prev) => (prev === filterValue ? null : filterValue));
  }

  async function handleAdvanceToken(tokenId: string, nextStage: TokenStage) {
    try {
      const updated = await dispatch(
        updateTokenStage({ tokenId, stage: nextStage }),
      ).unwrap();
      dispatch(
        addToast({
          variant: "success",
          title: "Token updated",
          message: `${updated.tokenNumber} moved to ${updated.stage}.`,
        }),
      );
      void dispatch(fetchSummary(selectedPeriod));
      void dispatch(fetchBottlenecks(selectedPeriod));
    } catch (errorMessage) {
      dispatch(
        addToast({
          variant: "error",
          title: "Update failed",
          message:
            typeof errorMessage === "string"
              ? errorMessage
              : "Could not advance token stage.",
        }),
      );
    }
  }

  const activePeriodMeta =
    PERIOD_OPTIONS.find((option) => option.value === selectedPeriod) ??
    PERIOD_OPTIONS[0];

  const totalTokens = summary?.totalTokensToday.count ?? 0;
  const deltaPct = summary?.totalTokensToday.deltaPctVsYesterday ?? 0;
  const deltaPrefix = deltaPct >= 0 ? `+${deltaPct}% ▲` : `${deltaPct}% ▼`;

  const walkInTokens = summary?.walkInTokens.count ?? 0;
  const walkInPct = summary?.walkInTokens.sharePct ?? 0;

  const appointmentTokens = summary?.appointmentTokens.count ?? 0;
  const appointmentPct = summary?.appointmentTokens.sharePct ?? 0;

  const pendingCount = summary?.currentlyPending.count ?? 0;
  const avgWait = summary?.currentlyPending.avgWaitMinutes ?? 0;
  const slaStatus = summary?.currentlyPending.slaStatus ?? "On Track";
  const slaIsElevated = slaStatus !== "On Track";

  return (
    <AdminShell
      title="Operations Dashboard"
      subtitle="Walk-in vs. Appointment token flow, stage-by-stage snapshot, and queue bottlenecks"
    >
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#FDF2F6] text-[#BE1F54] text-[13px] font-medium">
          {error}
        </div>
      )}

      {/* Period Filter Bar */}
      <div className="flex items-center justify-end mb-4">
        <div
          className="inline-flex items-center gap-1 rounded-xl bg-white p-1 border border-[#E2E8F0] shadow-xs"
          role="group"
          aria-label="Dashboard date range filter"
        >
          {PERIOD_OPTIONS.map((option) => {
            const active = selectedPeriod === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setSelectedPeriod(option.value)}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0F172A] text-white"
                    : "text-[#475569] hover:bg-[#F1F5F9]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Row: 4-Up KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <KpiBentoCard
          title={activePeriodMeta.kpiTitle}
          value={totalTokens}
          deltaLabel={`${deltaPrefix} ${activePeriodMeta.comparisonLabel}`}
          deltaTone={deltaPct >= 0 ? "positive" : "critical"}
          sparklinePoints={[Math.max(0, totalTokens - 6), Math.max(0, totalTokens - 3), Math.max(0, totalTokens - 1), totalTokens]}
          sparklineColor="#0D9488"
        />
        <KpiBentoCard
          title="Walk-in Tokens"
          value={walkInTokens}
          subtitle={`${walkInPct}% share`}
          deltaLabel={`${walkInPct}% of total`}
          deltaTone="critical"
          sparklinePoints={[Math.max(0, walkInTokens - 4), Math.max(0, walkInTokens - 2), Math.max(0, walkInTokens - 1), walkInTokens]}
          sparklineColor="#DB2C66"
        />
        <KpiBentoCard
          title="Appointment Tokens"
          value={appointmentTokens}
          subtitle={`${appointmentPct}% share`}
          deltaLabel={`${appointmentPct}% of total`}
          deltaTone="positive"
          sparklinePoints={[Math.max(0, appointmentTokens - 4), Math.max(0, appointmentTokens - 2), Math.max(0, appointmentTokens - 1), appointmentTokens]}
          sparklineColor="#0D9488"
        />
        <KpiBentoCard
          title="Currently Pending"
          value={pendingCount}
          subtitle={`Avg ${avgWait}m wait`}
          deltaLabel={slaStatus}
          deltaTone={slaIsElevated ? "critical" : "positive"}
          sparklinePoints={[Math.max(0, pendingCount - 2), Math.max(0, pendingCount - 1), pendingCount, pendingCount]}
          sparklineColor={slaIsElevated ? "#DB2C66" : "#0D9488"}
          href="/admin/doctors"
        />
      </div>

      {/* Bottom Row: Asymmetric 2-Column Split (62% / 38%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7">
          <StageSnapshotCard
            tokens={tokens}
            stageCounts={summary?.stageCounts}
            loading={loading}
            updatingTokenId={updatingTokenId}
            selectedStage={selectedStage}
            selectedVisitType={selectedVisitType}
            selectedAssigneeFilter={selectedBottleneck}
            onSelectStage={setSelectedStage}
            onSelectVisitType={setSelectedVisitType}
            onClearAssigneeFilter={() => setSelectedBottleneck(null)}
            onAdvanceToken={handleAdvanceToken}
          />
        </div>
        <div className="lg:col-span-5">
          <BottlenecksCard
            bottlenecks={bottlenecks}
            wsConnected={wsConnected}
            loading={loading}
            selectedFilter={selectedBottleneck}
            onSelectBottleneck={handleSelectBottleneck}
          />
        </div>
      </div>
    </AdminShell>
  );
}
