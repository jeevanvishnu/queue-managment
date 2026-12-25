"use client";

import { StatusPill } from "@/components/ui/StatusPill";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import type { DashboardBottleneckRow } from "@/lib/store/slices/dashboardSlice";

interface BottlenecksCardProps {
  bottlenecks: DashboardBottleneckRow[];
  wsConnected?: boolean;
  loading?: boolean;
  selectedFilter: string | null;
  onSelectBottleneck: (filterValue: string) => void;
}

export function BottlenecksCard({
  bottlenecks,
  wsConnected = false,
  loading = false,
  selectedFilter,
  onSelectBottleneck,
}: BottlenecksCardProps) {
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
        <StatusPill
          label={wsConnected ? "Live" : "Syncing"}
          tone={wsConnected ? "positive" : "neutral"}
        />
      </div>

      {loading && bottlenecks.length === 0 ? (
        <div className="py-10 flex justify-center">
          <HeartbeatLoader color="#ec4899" />
        </div>
      ) : bottlenecks.length === 0 ? (
        <div className="py-10 text-center text-[13px] text-[#71717A]">
          No active queue bottlenecks.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {bottlenecks.map((row) => {
            const capacityPct = Math.min(100, Math.max(0, row.loadPct));
            const isBottleneck = capacityPct >= 67 || row.waitingCount >= 4;
            const isBusy = !isBottleneck && (capacityPct >= 50 || row.waitingCount === 3);
            const barColor = isBottleneck
              ? "#DB2C66"
              : isBusy
                ? "#D97706"
                : "#0D9488";
            const filterValue = row.doctorId ? row.station : row.stage;
            const isSelected = selectedFilter === filterValue;

            return (
              <button
                key={row.doctorId ? `doc-${row.doctorId}` : `stage-${row.stage}`}
                type="button"
                onClick={() => onSelectBottleneck(filterValue)}
                className={`w-full text-left p-3.5 rounded-xl tactile-press ${
                  isSelected ? "bg-[#FDF2F6]" : "bg-[#F7F7F8] hover:bg-[#F1F1F4]"
                }`}
              >
                <div className="grid grid-cols-[minmax(120px,1.2fr)_84px_1.2fr] items-center gap-3">
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-[#141418] truncate">
                      {row.station}
                    </div>
                    <div className="text-[12px] text-[#71717A] truncate">
                      {row.stage}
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
                      {row.oldestPendingToken ?? "—"}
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
      )}
    </section>
  );
}
