"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useClinicStore } from "@/components/ClinicProvider";
import { StatusPill } from "@/components/ui/StatusPill";
import { KioskPreviewCard } from "@/components/kiosk/KioskPreviewCard";
import { TvPreviewCard } from "@/components/kiosk/TvPreviewCard";
import { KioskAdsLayoutMode, TvLayoutMode } from "@/lib/types";

type ActiveTab = "kiosk" | "tv" | "ads";

type AdMediaType = "image" | "video";

interface KioskAd {
  id: string;
  title: string;
  mediaType: AdMediaType;
  mediaUrl: string;
  durationSec: number;
  active: boolean;
}

const INITIAL_ADS: KioskAd[] = [
  {
    id: "ad-1",
    title: "Seasonal Flu Vaccination Drive",
    mediaType: "image",
    mediaUrl: "/logo.webp",
    durationSec: 10,
    active: true,
  },
  {
    id: "ad-2",
    title: "Annual Health Checkup Package",
    mediaType: "video",
    mediaUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
    durationSec: 15,
    active: true,
  },
];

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

  // Ads Management state
  const [ads, setAds] = useState<KioskAd[]>(INITIAL_ADS);
  const [adTitle, setAdTitle] = useState("");
  const [adMediaType, setAdMediaType] = useState<AdMediaType>("image");
  const [adMediaUrl, setAdMediaUrl] = useState("");
  const [adDuration, setAdDuration] = useState(10);
  const [selectedAdId, setSelectedAdId] = useState<string>("ad-1");

  function showToast(message: string) {
    setSavedToast(message);
    setTimeout(() => setSavedToast(null), 3000);
  }

  function handlePublish() {
    const messages: Record<ActiveTab, string> = {
      kiosk: "Kiosk configuration published to active terminals.",
      tv: "TV display settings published to connected screens.",
      ads: "Advertisement playlist published to kiosk and TV screens.",
    };
    showToast(messages[activeTab]);
  }

  function handleAdFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setAdMediaUrl(objectUrl);
    if (!adTitle.trim()) {
      setAdTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
    if (file.type.startsWith("video/")) {
      setAdMediaType("video");
    } else if (file.type.startsWith("image/")) {
      setAdMediaType("image");
    }
  }

  function handleAddAd(e: FormEvent) {
    e.preventDefault();
    if (!adTitle.trim() || !adMediaUrl.trim()) return;
    const newAd: KioskAd = {
      id: `ad-${Date.now()}`,
      title: adTitle.trim(),
      mediaType: adMediaType,
      mediaUrl: adMediaUrl.trim(),
      durationSec: Math.max(3, Number(adDuration) || 10),
      active: true,
    };
    setAds((prev) => [newAd, ...prev]);
    setSelectedAdId(newAd.id);
    setAdTitle("");
    setAdMediaUrl("");
    setAdDuration(10);
    showToast(`Added "${newAd.title}" to advertisement playlist.`);
  }

  function handleToggleAd(id: string) {
    setAds((prev) =>
      prev.map((ad) => (ad.id === id ? { ...ad, active: !ad.active } : ad))
    );
  }

  function handleDeleteAd(id: string) {
    setAds((prev) => {
      const next = prev.filter((ad) => ad.id !== id);
      if (selectedAdId === id) {
        setSelectedAdId(next[0]?.id ?? "");
      }
      return next;
    });
    showToast("Advertisement deleted.");
  }

  const previewAd = ads.find((ad) => ad.id === selectedAdId) ?? ads[0] ?? null;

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
      <div className="inline-flex flex-wrap p-1 bg-white rounded-xl mb-4 gap-1">
        {[
          { id: "kiosk" as const, label: "Self-Service Kiosk" },
          { id: "tv" as const, label: "TV Waiting-Room Display" },
          { id: "ads" as const, label: "Ads Management" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-[13px] font-medium tactile-press ${
              activeTab === tab.id
                ? "bg-[#141418] text-white"
                : "text-[#52525B] hover:text-[#141418]"
            }`}
          >
            {tab.label}
          </button>
        ))}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                    Ads Screen Text
                  </label>
                  <input
                    type="text"
                    value={kioskConfig.adsScreenText}
                    onChange={(e) => updateKioskConfig({ adsScreenText: e.target.value })}
                    placeholder="Enter promotional or ads message"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                    Ads Screen Layout
                  </label>
                  <select
                    value={kioskConfig.adsLayoutMode}
                    onChange={(e) =>
                      updateKioskConfig({
                        adsLayoutMode: e.target.value as KioskAdsLayoutMode,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                  >
                    <option value="Split Screen">Split Screen</option>
                    <option value="Side by Side">Side by Side</option>
                    <option value="Bottom Banner">Bottom Banner</option>
                    <option value="Full Screen">Full Screen (Idle)</option>
                    <option value="Off">Off</option>
                  </select>
                </div>
              </div>
            </section>
          </div>

          {/* Kiosk Live Preview */}
          <div className="lg:col-span-5">
            <KioskPreviewCard config={kioskConfig} />
          </div>
        </div>
      ) : activeTab === "tv" ? (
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
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Add Ad & Playlist */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <section className="bg-white rounded-2xl p-6">
              <h2 className="text-[18px] font-medium text-[#141418] mb-4">
                Add Advertisement (Image / Video)
              </h2>

              <form onSubmit={handleAddAd} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                      Ad Title
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dental Checkup Offer"
                      value={adTitle}
                      onChange={(e) => setAdTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                      Media Type
                    </label>
                    <select
                      value={adMediaType}
                      onChange={(e) => setAdMediaType(e.target.value as AdMediaType)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                    >
                      <option value="image">Image</option>
                      <option value="video">Video</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                      Media URL or Upload File
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="https://... or choose a file below"
                      value={adMediaUrl}
                      onChange={(e) => setAdMediaUrl(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                      Duration (sec)
                    </label>
                    <input
                      type="number"
                      min={3}
                      max={120}
                      value={adDuration}
                      onChange={(e) => setAdDuration(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] tabular-nums focus:outline-none focus:border-[#DB2C66]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F7F7F8] hover:bg-[#E4E4E7]/60 text-[13px] font-medium text-[#141418] cursor-pointer">
                    <span>Upload Image / Video</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleAdFileChange}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press"
                  >
                    Add Advertisement
                  </button>
                </div>
              </form>
            </section>

            <section className="bg-white rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[18px] font-medium text-[#141418]">
                  Ad Playlist ({ads.length})
                </h2>
              </div>

              {ads.length === 0 ? (
                <div className="p-8 rounded-xl bg-[#F7F7F8] text-center text-[13px] text-[#71717A]">
                  No advertisements added yet. Use the form above to add an image or video ad.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {ads.map((ad) => (
                    <div
                      key={ad.id}
                      onClick={() => setSelectedAdId(ad.id)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F7F8] cursor-pointer border transition-colors ${
                        previewAd?.id === ad.id
                          ? "border-[#DB2C66]"
                          : "border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-10 rounded-lg bg-white border border-[#E4E4E7] overflow-hidden shrink-0 flex items-center justify-center">
                          {ad.mediaType === "image" ? (
                            <img
                              src={ad.mediaUrl}
                              alt={ad.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-[10px] font-mono font-medium text-[#0F766E]">
                              VIDEO
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium text-[#141418] truncate">
                            {ad.title}
                          </div>
                          <div className="text-[12px] text-[#71717A] capitalize">
                            {ad.mediaType} • {ad.durationSec}s
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-3 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <StatusPill
                          label={ad.active ? "Active" : "Paused"}
                          tone={ad.active ? "positive" : "neutral"}
                        />
                        <button
                          type="button"
                          onClick={() => handleToggleAd(ad.id)}
                          aria-label={`Toggle ${ad.title}`}
                          className={`w-10 h-6 rounded-full p-0.5 transition-colors inline-flex items-center ${
                            ad.active ? "bg-[#0D9488]" : "bg-[#E4E4E7]"
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full bg-white transition-transform ${
                              ad.active ? "translate-x-4" : "translate-x-0"
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAd(ad.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#DC2626] text-[12px] font-medium text-[#DC2626]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Ad Live Preview */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-[15px] font-medium text-[#141418]">
                    Ad Screen Preview
                  </h3>
                  <p className="text-[12px] text-[#71717A]">
                    Click an item in the playlist to preview
                  </p>
                </div>
                {previewAd && (
                  <span className="px-2.5 py-1 rounded-md bg-[#F0FDFA] text-[#0F766E] text-[12px] font-medium uppercase">
                    {previewAd.mediaType}
                  </span>
                )}
              </div>

              <div className="rounded-2xl bg-[#141418] p-4 min-h-[280px] flex flex-col justify-between overflow-hidden">
                {previewAd ? (
                  <>
                    <div className="flex-1 flex items-center justify-center rounded-xl overflow-hidden bg-black/40 min-h-[210px]">
                      {previewAd.mediaType === "image" ? (
                        <img
                          src={previewAd.mediaUrl}
                          alt={previewAd.title}
                          className="max-h-[240px] w-full object-contain"
                        />
                      ) : (
                        <video
                          key={previewAd.mediaUrl}
                          src={previewAd.mediaUrl}
                          controls
                          muted
                          className="max-h-[240px] w-full object-contain"
                        />
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-white">
                      <span className="text-[13px] font-medium truncate">
                        {previewAd.title}
                      </span>
                      <span className="text-[11px] font-mono text-white/70 tabular-nums shrink-0 ml-2">
                        {previewAd.durationSec}s
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-[13px] text-white/60">
                    No advertisement selected
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
