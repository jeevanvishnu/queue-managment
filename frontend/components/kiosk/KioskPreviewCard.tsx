"use client";

import { useState } from "react";
import { KioskConfig } from "@/lib/types";

interface KioskPreviewCardProps {
  config: KioskConfig;
}

export function KioskPreviewCard({ config }: KioskPreviewCardProps) {
  void config;
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="bg-white rounded-2xl p-6 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-[15px] font-medium text-[#141418]">
            Kiosk Screen Preview
          </h3>
          <p className="text-[12px] text-[#71717A]">
            Live touch-terminal layout
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="px-2.5 py-1 rounded-md bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#3F3F46] text-[12px] font-medium transition-colors"
            title="Reload live kiosk screen"
          >
            Reload
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-md bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#3F3F46] text-[12px] font-medium transition-colors"
            title="Open live kiosk page in new tab"
          >
            Open ↗
          </a>
        </div>
      </div>

      {/* Touch Kiosk Hardware Frame */}
      <div className="flex flex-col items-center">
        <div className="w-full rounded-[26px] bg-[#18181B] p-3.5 shadow-[0_18px_40px_-15px_rgba(20,20,24,0.35)] border border-[#27272A]">
          {/* Top Bezel Sensor Bar */}
          <div className="flex items-center justify-center gap-2 pb-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3F3F46]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27272A] ring-1 ring-[#3F3F46] flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-[#52525B]" />
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" title="Kiosk Online" />
          </div>

          {/* Live /page Screen Viewport */}
          <div className="w-full h-[540px] rounded-[16px] overflow-hidden bg-[#F7F7F8] border border-[#27272A]">
            <iframe
              key={reloadKey}
              src="/"
              title="Live Kiosk Screen"
              className="w-full h-full border-0 bg-[#F7F7F8]"
            />
          </div>

          {/* Bottom Bezel Touch Bar */}
          <div className="flex items-center justify-center pt-2.5">
            <span className="w-14 h-1 rounded-full bg-[#3F3F46]" />
          </div>
        </div>

        {/* Kiosk Stand Neck & Base */}
        <div className="w-20 h-3 bg-[#27272A] border-x border-[#3F3F46]" />
        <div className="w-40 h-2 rounded-full bg-[#18181B] shadow-sm" />
      </div>
    </div>
  );
}
