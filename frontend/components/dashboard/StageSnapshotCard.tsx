"use client";

import { useState } from "react";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { TokenItem, TokenStage, TokenStatus, VisitType } from "@/lib/types";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { PillTone, StatusPill } from "@/components/ui/StatusPill";

interface StageSnapshotCardProps {
  tokens: TokenItem[];
  stageCounts?: Record<TokenStage, number>;
  loading?: boolean;
  updatingTokenId?: string | null;
  selectedStage: TokenStage | "All";
  selectedVisitType: VisitType | "All";
  selectedAssigneeFilter: string | null;
  onSelectStage: (stage: TokenStage | "All") => void;
  onSelectVisitType: (visitType: VisitType | "All") => void;
  onClearAssigneeFilter: () => void;
  onAdvanceToken: (tokenId: string, nextStage: TokenStage) => void;
}

const STAGES: TokenStage[] = ["Reception", "Vital Signs", "Consultation", "Completed"];

function getStatusTone(status: TokenStatus): PillTone {
  switch (status) {
    case "Completed":
      return "positive";
    case "In Progress":
      return "info";
    case "Delayed":
      return "critical";
    case "On Hold":
      return "neutral";
    case "Waiting":
    default:
      return "warn";
  }
}

function getNextStage(current: TokenStage): TokenStage | null {
  switch (current) {
    case "Reception":
      return "Vital Signs";
    case "Vital Signs":
      return "Consultation";
    case "Consultation":
      return "Completed";
    case "Completed":
      return null;
  }
}

export function StageSnapshotCard({
  tokens,
  stageCounts: summaryStageCounts,
  loading = false,
  updatingTokenId = null,
  selectedStage,
  selectedVisitType,
  selectedAssigneeFilter,
  onSelectStage,
  onSelectVisitType,
  onClearAssigneeFilter,
  onAdvanceToken,
}: StageSnapshotCardProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const stageCounts =
    summaryStageCounts ??
    STAGES.reduce<Record<TokenStage, number>>(
      (acc, stage) => {
        acc[stage] = tokens.filter((t) => t.stage === stage).length;
        return acc;
      },
      { Reception: 0, "Vital Signs": 0, Consultation: 0, Completed: 0 },
    );

  const filteredTokens = tokens.filter((token) => {
    if (selectedStage !== "All" && token.stage !== selectedStage) return false;
    if (selectedVisitType !== "All" && token.visitType !== selectedVisitType) return false;
    if (selectedAssigneeFilter) {
      const matchesStage = token.stage === selectedAssigneeFilter;
      const matchesDoctor = token.assignedTo === selectedAssigneeFilter;
      if (!matchesStage && !matchesDoctor) return false;
    }
    return true;
  });

  return (
    <section className="bg-white rounded-2xl p-6 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div>
          <h2 className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
            Stage-by-Stage Snapshot
          </h2>
          <p className="text-[12px] text-[#71717A] mt-0.5">
            Live queue progression across Reception, Vital Signs, and Doctor Consultation
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(["All", "Walk-in", "Appointment"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onSelectVisitType(type)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium tactile-press ${
                selectedVisitType === type
                  ? "bg-[#141418] text-white"
                  : "bg-[#F1F1F4] text-[#52525B] hover:text-[#141418]"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Stage Pipeline Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
        {STAGES.map((stage, idx) => {
          const active = selectedStage === stage;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => onSelectStage(active ? "All" : stage)}
              className={`text-left px-3.5 py-2.5 rounded-lg tactile-press ${
                active
                  ? "bg-[#FDF2F6] text-[#DB2C66]"
                  : "bg-[#F7F7F8] text-[#141418] hover:bg-[#F1F1F4]"
              }`}
            >
              <div className="text-[11px] font-medium text-[#71717A] uppercase tracking-[0.02em]">
                {idx + 1}. {stage}
              </div>
              <div className="text-[20px] font-medium tabular-nums mt-0.5">
                {stageCounts[stage]}
              </div>
            </button>
          );
        })}
      </div>

      {selectedAssigneeFilter && (
        <div className="flex items-center justify-between bg-[#FDF2F6] text-[#BE1F54] px-3.5 py-2 rounded-lg mb-4 text-[12px] font-medium">
          <span>Filtered by bottleneck: {selectedAssigneeFilter}</span>
          <button
            type="button"
            onClick={onClearAssigneeFilter}
            className="underline hover:no-underline"
          >
            Clear filter
          </button>
        </div>
      )}

      {/* Token Table */}
      <div className="overflow-x-auto -mx-2 px-2">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="text-[12px] font-medium text-[#71717A] tracking-[0.01em]">
              <th className="pb-3 font-medium">Token</th>
              <th className="pb-3 font-medium">Patient</th>
              <th className="pb-3 font-medium">Type</th>
              <th className="pb-3 font-medium">Stage</th>
              <th className="pb-3 font-medium">Assigned To</th>
              <th className="pb-3 font-medium">Wait</th>
              <th className="pb-3 font-medium">Status</th>
              <th className="pb-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && filteredTokens.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center">
                  <div className="flex justify-center">
                    <HeartbeatLoader color="#ec4899" />
                  </div>
                </td>
              </tr>
            ) : filteredTokens.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-[13px] text-[#71717A]">
                  No tokens match the current filter.
                </td>
              </tr>
            ) : (
              filteredTokens.map((token) => {
                const nextStage = getNextStage(token.stage);
                return (
                  <tr key={token.id} className="group">
                    <td className="py-3.5 pr-3">
                      <span className="font-mono text-[13px] font-medium text-[#141418] tabular-nums">
                        {token.tokenNumber}
                      </span>
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-3">
                        <AvatarBadge
                          name={token.patientName}
                          tone={token.visitType === "Walk-in" ? "primary" : "teal"}
                        />
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium text-[#141418] truncate">
                            {token.patientName}
                          </div>
                          <div className="text-[12px] text-[#71717A] tabular-nums truncate">
                            {token.patientMeta}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-3">
                      <span
                        className={`inline-flex px-2 py-1 rounded-md text-[12px] font-medium ${
                          token.visitType === "Walk-in"
                            ? "bg-[#FDF2F6] text-[#BE1F54]"
                            : "bg-[#F0FDFA] text-[#0F766E]"
                        }`}
                      >
                        {token.visitType}
                      </span>
                    </td>
                    <td className="py-3.5 pr-3 text-[13px] text-[#52525B]">
                      {token.stage}
                    </td>
                    <td className="py-3.5 pr-3 text-[13px] text-[#52525B]">
                      {token.assignedTo}
                    </td>
                    <td className="py-3.5 pr-3">
                      <span
                        className={`text-[13px] tabular-nums font-medium ${
                          token.waitMinutes >= 15 ? "text-[#BE1F54]" : "text-[#52525B]"
                        }`}
                      >
                        {token.waitMinutes}m
                      </span>
                    </td>
                    <td className="py-3.5 pr-3">
                      <StatusPill
                        label={token.status}
                        tone={getStatusTone(token.status)}
                      />
                    </td>
                    <td className="py-3.5 text-right relative">
                      <button
                        type="button"
                        disabled={updatingTokenId === token.id}
                        onClick={() =>
                          setOpenMenuId(openMenuId === token.id ? null : token.id)
                        }
                        aria-label={`Actions for ${token.tokenNumber}`}
                        className="w-8 h-8 rounded-lg hover:bg-[#F1F1F4] text-[#52525B] inline-flex items-center justify-center tactile-press disabled:opacity-50"
                      >
                        ⋮
                      </button>

                      {openMenuId === token.id && (
                        <div className="absolute right-0 top-12 z-20 w-44 bg-white rounded-xl p-1.5 floating-elevation text-left">
                          {nextStage ? (
                            <button
                              type="button"
                              onClick={() => {
                                onAdvanceToken(token.id, nextStage);
                                setOpenMenuId(null);
                              }}
                              className="w-full text-left px-3 py-2 rounded-lg text-[13px] text-[#141418] hover:bg-[#F1F1F4]"
                            >
                              Move to {nextStage}
                            </button>
                          ) : (
                            <div className="px-3 py-2 text-[12px] text-[#71717A]">
                              Token completed
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
