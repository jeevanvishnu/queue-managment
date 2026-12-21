"use client";

import { DoctorProfile, TokenItem } from "@/lib/types";
import { StatusPill } from "@/components/ui/StatusPill";

interface BottleneckRow {
  id: string;
  label: string;
  sublabel: string;
  waitingCount: number;
  avgWaitMinutes: number;
  oldestToken: string;
  filterValue: string;
}

interface BottlenecksCardProps {
  tokens: TokenItem[];
  doctors: DoctorProfile[];
  selectedFilter: string | null;
  onSelectBottleneck: (filterValue: string) => void;
}

export function BottlenecksCard({
  tokens,
  doctors,
  selectedFilter,
  onSelectBottleneck,
}: BottlenecksCardProps) {
  function buildStageRow(stage: "Reception" | "Vital Signs", sublabel: string): BottleneckRow {
    const waiting = tokens.filter(
      (t) => t.stage === stage && (t.status === "Waiting" || t.status === "Delayed")
    );
    const avgWait =
      waiting.length > 0
        ? Math.round(waiting.reduce((sum, t) => sum + t.waitMinutes, 0) / waiting.length)
        : 0;
    const oldest =
      waiting.length > 0
        ? [...waiting].sort((a, b) => b.waitMinutes - a.waitMinutes)[0].tokenNumber
        : "—";

    return {
      id: `stage-${stage}`,
      label: stage,
      sublabel,
      waitingCount: waiting.length,
      avgWaitMinutes: avgWait,
      oldestToken: oldest,
      filterValue: stage,
    };
  }

  const stageRows: BottleneckRow[] = [
    buildStageRow("Reception", "Registration & Check-in"),
    buildStageRow("Vital Signs", "Nursing Triage Bays"),
  ];

  const doctorRows: BottleneckRow[] = doctors.map((doc) => {
    const waiting = tokens.filter(
      (t) =>
        t.doctorId === doc.id &&
        t.stage === "Consultation" &&
        (t.status === "Waiting" || t.status === "Delayed")
    );
    const avgWait =
      waiting.length > 0
        ? Math.round(waiting.reduce((sum, t) => sum + t.waitMinutes, 0) / waiting.length)
        : 0;
    const oldest =
      waiting.length > 0
        ? [...waiting].sort((a, b) => b.waitMinutes - a.waitMinutes)[0].tokenNumber
        : "—";

    return {
      id: doc.id,
      label: doc.name,
      sublabel: `${doc.specialty} • ${doc.room}`,
      waitingCount: waiting.length,
      avgWaitMinutes: avgWait,
      oldestToken: oldest,
      filterValue: doc.name,
    };
  });

  const allRows = [...stageRows, ...doctorRows].sort(
    (a, b) => b.waitingCount - a.waitingCount
  );

  return (
    <section className="bg-white rounded-2xl p-6 flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
            Queue Bottlenecks
          </h2>
          <p className="text-[12px] text-[#71717A] mt-0.5">
            Click any stage or doctor to filter the live snapshot
          </p>
        </div>
        <StatusPill label="Live" tone="positive" />
      </div>

      <div className="flex flex-col gap-4">
        {allRows.map((row) => {
          const capacityPct = Math.min(100, Math.round((row.waitingCount / 6) * 100));
          const isBottleneck = row.waitingCount >= 4;
          const isBusy = row.waitingCount === 3;
          const barColor = isBottleneck
            ? "#DB2C66"
            : isBusy
              ? "#D97706"
              : "#0D9488";
          const isSelected = selectedFilter === row.filterValue;

          return (
            <button
              key={row.id}
              type="button"
              onClick={() => onSelectBottleneck(row.filterValue)}
              className={`w-full text-left p-3.5 rounded-xl tactile-press ${
                isSelected ? "bg-[#FDF2F6]" : "bg-[#F7F7F8] hover:bg-[#F1F1F4]"
              }`}
            >
              <div className="grid grid-cols-[minmax(120px,1.2fr)_84px_1.2fr] items-center gap-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-medium text-[#141418] truncate">
                    {row.label}
                  </div>
                  <div className="text-[12px] text-[#71717A] truncate">
                    {row.sublabel}
                  </div>
                </div>

                <div className="text-[13px] font-medium text-[#141418] tabular-nums">
                  {row.waitingCount} waiting
                </div>

                <div>
                  <div className="flex items-center justify-between text-[12px] font-medium tabular-nums mb-1.5">
                    <span style={{ color: isBottleneck ? "#BE1F54" : "#52525B" }}>
                      {capacityPct}% load
                    </span>
                    <span className="text-[#71717A]">Avg {row.avgWaitMinutes}m</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#E4E4E7] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(capacityPct, row.waitingCount > 0 ? 12 : 0)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[#E4E4E7]/60 text-[12px] text-[#71717A]">
                <span className="tabular-nums">
                  Oldest pending:{" "}
                  <strong className="font-mono font-medium text-[#141418]">
                    {row.oldestToken}
                  </strong>
                </span>
                <StatusPill
                  label={isBottleneck ? "Bottleneck" : isBusy ? "Busy" : "Normal"}
                  tone={isBottleneck ? "critical" : isBusy ? "warn" : "positive"}
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
