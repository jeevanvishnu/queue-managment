"use client";

import { useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useClinicStore } from "@/components/ClinicProvider";
import { KpiBentoCard } from "@/components/ui/KpiBentoCard";
import { StageSnapshotCard } from "@/components/dashboard/StageSnapshotCard";
import { BottlenecksCard } from "@/components/dashboard/BottlenecksCard";
import { TokenStage, VisitType } from "@/lib/types";

export default function AdminDashboardPage() {
  const { tokens, doctors, updateTokenStage } = useClinicStore();
  const [selectedStage, setSelectedStage] = useState<TokenStage | "All">("All");
  const [selectedVisitType, setSelectedVisitType] = useState<VisitType | "All">("All");
  const [selectedBottleneck, setSelectedBottleneck] = useState<string | null>(null);

  const totalTokens = tokens.length;
  const walkInTokens = tokens.filter((t) => t.visitType === "Walk-in").length;
  const appointmentTokens = tokens.filter((t) => t.visitType === "Appointment").length;
  const pendingTokens = tokens.filter((t) => t.stage !== "Completed");

  const walkInPct = totalTokens > 0 ? Math.round((walkInTokens / totalTokens) * 100) : 0;
  const appointmentPct =
    totalTokens > 0 ? Math.round((appointmentTokens / totalTokens) * 100) : 0;
  const avgWait =
    pendingTokens.length > 0
      ? Math.round(
          pendingTokens.reduce((sum, t) => sum + t.waitMinutes, 0) / pendingTokens.length
        )
      : 0;

  function handleSelectBottleneck(filterValue: string) {
    setSelectedBottleneck((prev) => (prev === filterValue ? null : filterValue));
  }

  return (
    <AdminShell
      title="Operations Dashboard"
      subtitle="Walk-in vs. Appointment token flow, stage-by-stage snapshot, and queue bottlenecks"
    >
      {/* Top Row: 4-Up KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <KpiBentoCard
          title="Total Tokens Today"
          value={totalTokens}
          deltaLabel="+18% ▲ vs. yesterday"
          deltaTone="positive"
          sparklinePoints={[22, 31, 28, 42]}
          sparklineColor="#0D9488"
        />
        <KpiBentoCard
          title="Walk-in Tokens"
          value={walkInTokens}
          subtitle={`${walkInPct}% share`}
          deltaLabel="+12% ▲"
          deltaTone="critical"
          sparklinePoints={[14, 19, 17, 25]}
          sparklineColor="#DB2C66"
        />
        <KpiBentoCard
          title="Appointment Tokens"
          value={appointmentTokens}
          subtitle={`${appointmentPct}% share`}
          deltaLabel="+9% ▲"
          deltaTone="positive"
          sparklinePoints={[10, 12, 15, 17]}
          sparklineColor="#0D9488"
        />
        <KpiBentoCard
          title="Currently Pending"
          value={pendingTokens.length}
          subtitle={`Avg ${avgWait}m wait`}
          deltaLabel={avgWait >= 12 ? "Elevated wait" : "Within SLA"}
          deltaTone={avgWait >= 12 ? "critical" : "positive"}
          sparklinePoints={[9, 12, 14, pendingTokens.length]}
          sparklineColor={avgWait >= 12 ? "#DB2C66" : "#0D9488"}
          href="/admin/doctors"
        />
      </div>

      {/* Bottom Row: Asymmetric 2-Column Split (62% / 38%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7">
          <StageSnapshotCard
            tokens={tokens}
            selectedStage={selectedStage}
            selectedVisitType={selectedVisitType}
            selectedAssigneeFilter={selectedBottleneck}
            onSelectStage={setSelectedStage}
            onSelectVisitType={setSelectedVisitType}
            onClearAssigneeFilter={() => setSelectedBottleneck(null)}
            onAdvanceToken={(tokenId, nextStage) => updateTokenStage(tokenId, nextStage)}
          />
        </div>
        <div className="lg:col-span-5">
          <BottlenecksCard
            tokens={tokens}
            doctors={doctors}
            selectedFilter={selectedBottleneck}
            onSelectBottleneck={handleSelectBottleneck}
          />
        </div>
      </div>
    </AdminShell>
  );
}
