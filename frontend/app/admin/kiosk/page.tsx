"use client";

import { useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useClinicStore } from "@/components/ClinicProvider";
import { StatusPill } from "@/components/ui/StatusPill";
import { KioskPreviewCard } from "@/components/kiosk/KioskPreviewCard";
import { TvPreviewCard } from "@/components/kiosk/TvPreviewCard";
import { TvLayoutMode } from "@/lib/types";

type ActiveTab = "kiosk" | "tv";

export default function KioskManagementPage() {
  const {
    kiosks,
    kioskConfig,
    tvDevices,
    tvConfig,
    toggleKioskDevice,
    updateKioskConfig,
    toggleTvDevice,
    updateTvConfig,
  } = useClinicStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>("kiosk");
  const [savedToast, setSavedToast] = useState<string | null>(null);

  function handlePublish() {
    setSavedToast(
      activeTab === "kiosk"
        ? "Kiosk configuration published to active terminals."
        : "TV display settings published to connected screens."
    );
    setTimeout(() => setSavedToast(null), 3000);
  }

  return (
    <AdminShell
      title="Kiosk & TV Display Management"
      subtitle="Modify self-service check-in kiosks and waiting-room TV queue boards"
      actions={
        <button
          type="button"
          onClick={handlePublish}
          className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press"
        >
          Save & Publish
        </button>
      }
    >
      {savedToast && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#F0FDFA] text-[#0F766E] text-[13px] font-medium flex items-center justify-between">
          <span>{savedToast}</span>
          <button
            type="button"
            onClick={() => setSavedToast(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Segmented Tab Control */}
      <div className="inline-flex p-1 bg-white rounded-xl mb-4">
        <button
          type="button"
          onClick={() => setActiveTab("kiosk")}
          className={`px-4 py-2 rounded-lg text-[13px] font-medium tactile-press ${
            activeTab === "kiosk"
              ? "bg-[#141418] text-white"
              : "text-[#52525B] hover:text-[#141418]"
          }`}
        >
          Self-Service Kiosk
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("tv")}
          className={`px-4 py-2 rounded-lg text-[13px] font-medium tactile-press ${
            activeTab === "tv"
              ? "bg-[#141418] text-white"
              : "text-[#52525B] hover:text-[#141418]"
          }`}
        >
          TV Waiting-Room Display
        </button>
      </div>

      {activeTab === "kiosk" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Kiosk Settings & Devices */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <section className="bg-white rounded-2xl p-6">
              <h2 className="text-[18px] font-medium text-[#141418] mb-4">
                Registered Kiosk Terminals
              </h2>
              <div className="flex flex-col gap-3">
                {kiosks.map((device) => (
                  <div
                    key={device.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F7F8]"
                  >
                    <div>
                      <div className="text-[14px] font-medium text-[#141418]">
                        {device.name}
                      </div>
                      <div className="text-[12px] text-[#71717A]">
                        {device.location} • Heartbeat: {device.lastHeartbeat}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill
                        label={device.online ? "Online" : "Offline"}
                        tone={device.online ? "positive" : "neutral"}
                      />
                      <button
                        type="button"
                        onClick={() => toggleKioskDevice(device.id)}
                        aria-label={`Toggle ${device.name}`}
                        className={`w-10 h-6 rounded-full p-0.5 transition-colors inline-flex items-center ${
                          device.enabled ? "bg-[#0D9488]" : "bg-[#E4E4E7]"
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full bg-white transition-transform ${
                            device.enabled ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-2xl p-6 flex flex-col gap-4">
              <h2 className="text-[18px] font-medium text-[#141418]">
                Kiosk Screen & Ticket Configuration
              </h2>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Welcome Headline
                </label>
                <input
                  type="text"
                  value={kioskConfig.headline}
                  onChange={(e) => updateKioskConfig({ headline: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Welcome Subtitle
                </label>
                <input
                  type="text"
                  value={kioskConfig.subtitle}
                  onChange={(e) => updateKioskConfig({ subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {[
                  {
                    key: "enableWalkIn" as const,
                    label: "Enable Walk-in Tokens",
                  },
                  {
                    key: "enableAppointment" as const,
                    label: "Enable Appointment Check-in",
                  },
                  {
                    key: "showEstimatedWait" as const,
                    label: "Show Estimated Wait Time",
                  },
                  {
                    key: "showQrCode" as const,
                    label: "Print Mobile Tracking QR",
                  },
                ].map((toggle) => (
                  <label
                    key={toggle.key}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#F7F7F8] cursor-pointer"
                  >
                    <span className="text-[13px] font-medium text-[#141418]">
                      {toggle.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={kioskConfig[toggle.key]}
                      onChange={(e) =>
                        updateKioskConfig({ [toggle.key]: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#DB2C66]"
                    />
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Ticket / Screen Footer Note
                </label>
                <input
                  type="text"
                  value={kioskConfig.footerNote}
                  onChange={(e) => updateKioskConfig({ footerNote: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>
            </section>
          </div>

          {/* Kiosk Live Preview */}
          <div className="lg:col-span-5">
            <KioskPreviewCard config={kioskConfig} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* TV Settings & Screens */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <section className="bg-white rounded-2xl p-6">
              <h2 className="text-[18px] font-medium text-[#141418] mb-4">
                Connected TV Displays
              </h2>
              <div className="flex flex-col gap-3">
                {tvDevices.map((tv) => (
                  <div
                    key={tv.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F7F8]"
                  >
                    <div>
                      <div className="text-[14px] font-medium text-[#141418]">
                        {tv.name}
                      </div>
                      <div className="text-[12px] text-[#71717A]">
                        Zone: {tv.zone}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill
                        label={tv.online ? "Online" : "Offline"}
                        tone={tv.online ? "positive" : "neutral"}
                      />
                      <button
                        type="button"
                        onClick={() => toggleTvDevice(tv.id)}
                        aria-label={`Toggle ${tv.name}`}
                        className={`w-10 h-6 rounded-full p-0.5 transition-colors inline-flex items-center ${
                          tv.enabled ? "bg-[#0D9488]" : "bg-[#E4E4E7]"
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full bg-white transition-transform ${
                            tv.enabled ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-2xl p-6 flex flex-col gap-4">
              <h2 className="text-[18px] font-medium text-[#141418]">
                TV Board Layout & Announcements
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                    Layout Mode
                  </label>
                  <select
                    value={tvConfig.layoutMode}
                    onChange={(e) =>
                      updateTvConfig({ layoutMode: e.target.value as TvLayoutMode })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                  >
                    <option value="Split View">Split View (Now Serving + Up Next)</option>
                    <option value="Stage-wise Board">Stage-wise Board</option>
                    <option value="Doctor-wise Grid">Doctor-wise Grid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                    Auto-Refresh Interval
                  </label>
                  <select
                    value={tvConfig.refreshSeconds}
                    onChange={(e) =>
                      updateTvConfig({
                        refreshSeconds: Number(e.target.value) as 5 | 10 | 15,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                  >
                    <option value={5}>Every 5 seconds</option>
                    <option value={10}>Every 10 seconds</option>
                    <option value={15}>Every 15 seconds</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: "showRoomNumber" as const, label: "Show Room / Cabin Number" },
                  { key: "showDoctorName" as const, label: "Show Doctor Name" },
                  { key: "chimeEnabled" as const, label: "Play Chime on Token Call" },
                  { key: "tickerEnabled" as const, label: "Show Bottom Ticker Banner" },
                ].map((toggle) => (
                  <label
                    key={toggle.key}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#F7F7F8] cursor-pointer"
                  >
                    <span className="text-[13px] font-medium text-[#141418]">
                      {toggle.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={tvConfig[toggle.key]}
                      onChange={(e) =>
                        updateTvConfig({ [toggle.key]: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#DB2C66]"
                    />
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Announcement Ticker Text
                </label>
                <input
                  type="text"
                  value={tvConfig.tickerText}
                  onChange={(e) => updateTvConfig({ tickerText: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>
            </section>
          </div>

          {/* TV Live Preview */}
          <div className="lg:col-span-5">
            <TvPreviewCard config={tvConfig} />
          </div>
        </div>
      )}
    </AdminShell>
  );
}
