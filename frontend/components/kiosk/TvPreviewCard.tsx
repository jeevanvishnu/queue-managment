"use client";

import Image from "next/image";
import { TvConfig } from "@/lib/types";

interface TvPreviewCardProps {
  config: TvConfig;
}

const SAMPLE_CALLS = [
  { token: "A-021", doctor: "Dr. Priya Nair", room: "Room 204", wait: "Now" },
  { token: "W-099", doctor: "Vitals Bay 1", room: "Bay 1", wait: "Now" },
  { token: "A-019", doctor: "Dr. Ahmed Al-Mansoor", room: "Room 201", wait: "4 min" },
  { token: "W-101", doctor: "Reception Desk 1", room: "Desk 1", wait: "6 min" },
];

export function TvPreviewCard({ config }: TvPreviewCardProps) {
  return (
    <div className="bg-white rounded-2xl p-6 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-[15px] font-medium text-[#141418]">
            TV Display Preview (16:9)
          </h3>
          <p className="text-[12px] text-[#71717A]">
            Mode: {config.layoutMode} • Sync {config.refreshSeconds}s
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-md bg-[#FDF2F6] text-[#BE1F54] text-[12px] font-medium">
          {config.chimeEnabled ? "Chime On" : "Muted"}
        </span>
      </div>

      {/* Simulated 16:9 TV Screen */}
      <div className="rounded-2xl bg-[#F7F7F8] border border-[#E4E4E7] p-4 flex flex-col justify-between min-h-[290px]">
        <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7]">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.webp"
              alt="Starcare Medical Centre"
              width={86}
              height={36}
              className="h-6 w-auto object-contain object-left"
            />
            <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
            <span className="text-[13px] font-medium text-[#141418]">
              Now Serving
            </span>
          </div>
          <span className="font-mono text-[12px] text-[#71717A] tabular-nums">
            10:34 AM
          </span>
        </div>

        {config.layoutMode === "Split View" && (
          <div className="grid grid-cols-12 gap-3 my-4 flex-1">
            <div className="col-span-5 bg-[#DB2C66] text-white rounded-xl p-4 flex flex-col justify-between">
              <span className="text-[11px] uppercase tracking-wider text-white/80">
                Now Calling
              </span>
              <div className="font-mono text-[32px] font-semibold tabular-nums leading-none my-2">
                A-021
              </div>
              <div className="text-[12px] text-white/90">
                {config.showRoomNumber && <div>Room 204</div>}
                {config.showDoctorName && (
                  <div className="text-white/75 text-[11px]">Dr. Priya Nair</div>
                )}
              </div>
            </div>

            <div className="col-span-7 bg-white rounded-xl p-3 flex flex-col justify-between">
              <div className="text-[11px] font-medium text-[#71717A] uppercase mb-2">
                Up Next
              </div>
              <div className="flex flex-col gap-2">
                {SAMPLE_CALLS.slice(1).map((item) => (
                  <div
                    key={item.token}
                    className="flex items-center justify-between text-[12px] py-1 border-b border-[#F1F1F4] last:border-0"
                  >
                    <span className="font-mono font-medium text-[#141418] tabular-nums">
                      {item.token}
                    </span>
                    {config.showDoctorName && (
                      <span className="text-[#52525B] truncate mx-2">
                        {item.doctor}
                      </span>
                    )}
                    <span className="text-[#0F766E] font-medium tabular-nums">
                      {config.showRoomNumber ? item.room : item.wait}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {config.layoutMode === "Stage-wise Board" && (
          <div className="grid grid-cols-3 gap-2.5 my-4 flex-1">
            {["Reception", "Vital Signs", "Doctors"].map((stage, idx) => (
              <div key={stage} className="bg-white rounded-xl p-3">
                <div className="text-[11px] font-medium text-[#71717A] mb-2">
                  {stage}
                </div>
                <div className="font-mono text-[20px] font-medium text-[#141418] tabular-nums">
                  {SAMPLE_CALLS[idx]?.token}
                </div>
                {config.showRoomNumber && (
                  <div className="text-[11px] text-[#0F766E] mt-1">
                    {SAMPLE_CALLS[idx]?.room}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {config.layoutMode === "Doctor-wise Grid" && (
          <div className="grid grid-cols-2 gap-2.5 my-4 flex-1">
            {SAMPLE_CALLS.map((item) => (
              <div key={item.token} className="bg-white rounded-xl p-3 flex items-center justify-between">
                <div>
                  <div className="font-mono text-[16px] font-semibold text-[#DB2C66] tabular-nums">
                    {item.token}
                  </div>
                  {config.showDoctorName && (
                    <div className="text-[11px] text-[#52525B] truncate max-w-[110px]">
                      {item.doctor}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  {config.showRoomNumber && (
                    <div className="text-[11px] font-medium text-[#141418]">
                      {item.room}
                    </div>
                  )}
                  {config.showWaitEstimate && (
                    <div className="text-[10px] text-[#0F766E] tabular-nums">
                      {item.wait}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {config.tickerEnabled && (
          <div className="bg-[#141418] text-white rounded-lg px-3 py-2 text-[11px] truncate">
            {config.tickerText}
          </div>
        )}
      </div>
    </div>
  );
}
