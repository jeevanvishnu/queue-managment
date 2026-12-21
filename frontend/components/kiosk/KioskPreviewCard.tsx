"use client";

import Image from "next/image";
import { KioskConfig } from "@/lib/types";

interface KioskPreviewCardProps {
  config: KioskConfig;
}

export function KioskPreviewCard({ config }: KioskPreviewCardProps) {
  return (
    <div className="bg-white rounded-2xl p-6 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-[15px] font-medium text-[#141418]">
            Kiosk Screen Preview
          </h3>
          <p className="text-[12px] text-[#71717A]">
            Live touch-terminal layout
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-md bg-[#F0FDFA] text-[#0F766E] text-[12px] font-medium">
          Interactive
        </span>
      </div>

      {/* Simulated Touch Kiosk Frame */}
      <div className="rounded-2xl bg-[#F7F7F8] p-5 border border-[#E4E4E7] flex flex-col justify-between min-h-[380px]">
        <div className="flex items-center justify-between">
          {config.showLogo ? (
            <Image
              src="/logo.webp"
              alt="Starcare Medical Centre"
              width={110}
              height={46}
              className="h-8 w-auto object-contain object-left"
            />
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1.5">
            {config.languages.map((lang) => (
              <span
                key={lang}
                className="px-2 py-1 rounded-md bg-white text-[11px] font-medium text-[#52525B]"
              >
                {lang}
              </span>
            ))}
          </div>
        </div>

        <div className="my-6 text-center">
          <h4 className="text-[20px] font-medium text-[#141418] tracking-[-0.02em]">
            {config.headline || "Welcome"}
          </h4>
          <p className="text-[13px] text-[#52525B] mt-1.5 max-w-xs mx-auto">
            {config.subtitle}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
            {config.enableWalkIn && (
              <div className="bg-[#DB2C66] text-white rounded-xl p-4 text-left">
                <div className="text-[14px] font-medium">Walk-in Visit</div>
                <div className="text-[11px] text-white/85 mt-1">
                  Get a new queue token
                </div>
                {config.showEstimatedWait && (
                  <div className="mt-3 text-[11px] font-mono tabular-nums bg-white/15 inline-block px-2 py-0.5 rounded">
                    Est. 12 min
                  </div>
                )}
              </div>
            )}

            {config.enableAppointment && (
              <div className="bg-[#0D9488] text-white rounded-xl p-4 text-left">
                <div className="text-[14px] font-medium">Appointment</div>
                <div className="text-[11px] text-white/85 mt-1">
                  Check in with booking ID
                </div>
                {config.showEstimatedWait && (
                  <div className="mt-3 text-[11px] font-mono tabular-nums bg-white/15 inline-block px-2 py-0.5 rounded">
                    Priority lane
                  </div>
                )}
              </div>
            )}

            {!config.enableWalkIn && !config.enableAppointment && (
              <div className="col-span-2 py-6 text-[12px] text-[#71717A] bg-white rounded-xl">
                Enable at least one check-in flow
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E4E4E7]">
          <p className="text-[11px] text-[#71717A] leading-snug">
            {config.footerNote}
          </p>
          {config.showQrCode && (
            <div className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] text-[10px] font-mono text-[#141418] shrink-0">
              QR TRACK
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
