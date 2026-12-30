"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { AdminShell } from "@/components/AdminShell";
import { KioskPreviewCard } from "@/components/kiosk/KioskPreviewCard";
import { TvPreviewCard } from "@/components/kiosk/TvPreviewCard";
import { FloorManagementSection } from "@/components/kiosk/FloorManagementSection";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  createAdminAd,
  createAdminBottomText,
  deleteAdminAd,
  deleteAdminBottomText,
  fetchAdminAds,
  fetchAdminBottomTexts,
  fetchAdminFloors,
  fetchAdminKioskConfig,
  fetchAdminTvConfig,
  toggleAdminAdStatus,
  updateAdminAd,
  updateAdminBottomText,
  updateAdminKioskConfig,
  updateAdminTvConfig,
  uploadAdminAdMedia,
} from "@/lib/store/slices/kioskAdminSlice";
import type {
  AdBottomTextItem,
  AdDisplayTarget,
  AdItem,
  AdMediaType,
  UpdateKioskConfigPayload,
  UpdateTvConfigPayload,
} from "@/lib/types";

type ActiveTab = "kiosk" | "tv" | "ads" | "floor";

const AD_DISPLAY_LABELS: Record<AdDisplayTarget, string> = {
  all: "All Displays",
  kiosk: "Kiosk",
  reception: "Reception",
  doctor: "Doctor",
  floor: "Floor Display",
};

function formatDisplayTargetLabel(
  displayTarget: AdDisplayTarget,
  targetFloor?: string | null,
): string {
  if (displayTarget === "floor") {
    return targetFloor ? `Floor: ${targetFloor}` : "Floor: All Floors";
  }
  return AD_DISPLAY_LABELS[displayTarget];
}

const DEFAULT_KIOSK_FORM: UpdateKioskConfigPayload & {
  kioskDisplayEnabled: boolean;
  kioskOfflineMessage: string;
} = {
  kioskDisplayEnabled: true,
  kioskOfflineMessage:
    "Self-service kiosk is currently offline. Please proceed to the reception desk.",
};

const DEFAULT_TV_FORM: UpdateTvConfigPayload & {
  tvDisplayEnabled: boolean;
  receptionTvEnabled: boolean;
  doctorTvEnabled: boolean;
  tvOfflineMessage: string;
} = {
  tvDisplayEnabled: true,
  receptionTvEnabled: true,
  doctorTvEnabled: true,
  tvOfflineMessage:
    "Waiting-room display is currently offline. Please listen for staff announcements.",
};

function ToggleButton({
  checked,
  onToggle,
  ariaLabel,
  disabled,
}: {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-label={ariaLabel}
      aria-pressed={checked}
      className={`w-10 h-6 rounded-full p-0.5 transition-colors inline-flex items-center disabled:opacity-50 ${
        checked ? "bg-[#0D9488]" : "bg-[#E4E4E7]"
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full bg-white transition-transform ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export default function KioskManagementPage() {
  const dispatch = useAppDispatch();
  const {
    kioskConfig,
    tvConfig,
    ads,
    bottomTexts,
    floors,
    loadingKiosk,
    loadingTv,
    loadingAds,
    loadingBottomTexts,
    savingKiosk,
    savingTv,
    uploadingMedia,
    savingAd,
    savingBottomText,
    mutatingAdIds,
    mutatingBottomTextIds,
  } = useAppSelector((state) => state.kioskAdmin);
  const { kioskConfigVersion, tvConfigVersion, adsVersion, floorsVersion } =
    useAppSelector((state) => state.realtime);

  const [activeTab, setActiveTab] = useState<ActiveTab>("kiosk");

  const [kioskDraft, setKioskDraft] = useState<Partial<typeof DEFAULT_KIOSK_FORM>>({});
  const [tvDraft, setTvDraft] = useState<Partial<typeof DEFAULT_TV_FORM>>({});

  const kioskForm = useMemo(
    () => ({
      ...DEFAULT_KIOSK_FORM,
      ...(kioskConfig ?? {}),
      ...kioskDraft,
    }),
    [kioskConfig, kioskDraft],
  );

  const tvForm = useMemo(
    () => ({
      ...DEFAULT_TV_FORM,
      ...(tvConfig ?? {}),
      ...tvDraft,
    }),
    [tvConfig, tvDraft],
  );

  // Ads Management form & filter state
  const [adFilterTarget, setAdFilterTarget] = useState<string>("all_filter");
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [adTitle, setAdTitle] = useState("");
  const [adMediaType, setAdMediaType] = useState<AdMediaType>("image");
  const [adCloudinaryUrl, setAdCloudinaryUrl] = useState("");
  const [adCloudinaryPublicId, setAdCloudinaryPublicId] = useState("");
  const [adDuration, setAdDuration] = useState(10);
  const [adDisplayTarget, setAdDisplayTarget] = useState<AdDisplayTarget>("all");
  const [adTargetFloor, setAdTargetFloor] = useState<string>("");
  const [adSortOrder, setAdSortOrder] = useState(0);
  const [adActive, setAdActive] = useState(true);
  const [selectedAdId, setSelectedAdId] = useState<string>("");

  // Bottom Ads Screen Text form state
  const [editingBottomTextId, setEditingBottomTextId] = useState<string | null>(null);
  const [bottomTextValue, setBottomTextValue] = useState("");
  const [bottomTextTarget, setBottomTextTarget] = useState<AdDisplayTarget>("all");
  const [bottomTextFloor, setBottomTextFloor] = useState<string>("");
  const [bottomTextActive, setBottomTextActive] = useState(true);

  // Initial data load (GET errors only per AGENTS.md)
  useEffect(() => {
    void dispatch(fetchAdminKioskConfig())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
    void dispatch(fetchAdminTvConfig())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
    void dispatch(fetchAdminAds())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
    void dispatch(fetchAdminBottomTexts())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
    void dispatch(fetchAdminFloors())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
  }, [dispatch]);

  // Real-time WebSocket auto-refresh
  useEffect(() => {
    if (kioskConfigVersion === 0) return;
    void dispatch(fetchAdminKioskConfig())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
  }, [dispatch, kioskConfigVersion]);

  useEffect(() => {
    if (tvConfigVersion === 0) return;
    void dispatch(fetchAdminTvConfig())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
  }, [dispatch, tvConfigVersion]);

  useEffect(() => {
    if (adsVersion === 0) return;
    void dispatch(fetchAdminAds())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
    void dispatch(fetchAdminBottomTexts())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
  }, [dispatch, adsVersion]);

  useEffect(() => {
    if (floorsVersion === 0) return;
    void dispatch(fetchAdminFloors())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
  }, [dispatch, floorsVersion]);

  function updateKioskField<K extends keyof typeof DEFAULT_KIOSK_FORM>(
    key: K,
    value: (typeof DEFAULT_KIOSK_FORM)[K],
  ) {
    setKioskDraft((prev) => ({ ...prev, [key]: value }));
  }

  function updateTvField<K extends keyof typeof DEFAULT_TV_FORM>(
    key: K,
    value: (typeof DEFAULT_TV_FORM)[K],
  ) {
    setTvDraft((prev) => ({ ...prev, [key]: value }));
  }

  const floorTargetOptions = useMemo(() => {
    const unique = new Set<string>();
    for (const entry of floors) {
      if (entry.floor.trim()) {
        unique.add(entry.floor.trim());
      }
    }
    for (const ad of ads) {
      if (ad.targetFloor?.trim()) {
        unique.add(ad.targetFloor.trim());
      }
    }
    for (const item of bottomTexts) {
      if (item.targetFloor?.trim()) {
        unique.add(item.targetFloor.trim());
      }
    }
    return Array.from(unique);
  }, [floors, ads, bottomTexts]);

  const filteredAds = useMemo(() => {
    if (adFilterTarget === "all_filter") return ads;
    if (adFilterTarget.startsWith("floor:")) {
      const floorName = adFilterTarget.slice("floor:".length);
      return ads.filter(
        (ad) => ad.displayTarget === "floor" && ad.targetFloor === floorName,
      );
    }
    return ads.filter((ad) => ad.displayTarget === adFilterTarget);
  }, [ads, adFilterTarget]);

  const previewAd: AdItem | null =
    ads.find((ad) => ad.id === selectedAdId) ?? filteredAds[0] ?? ads[0] ?? null;

  function resetAdForm() {
    setEditingAdId(null);
    setAdTitle("");
    setAdMediaType("image");
    setAdCloudinaryUrl("");
    setAdCloudinaryPublicId("");
    setAdDuration(10);
    setAdDisplayTarget("all");
    setAdTargetFloor("");
    setAdSortOrder(0);
    setAdActive(true);
  }

  function populateAdForEdit(ad: AdItem) {
    setEditingAdId(ad.id);
    setSelectedAdId(ad.id);
    setAdTitle(ad.title);
    setAdMediaType(ad.mediaType);
    setAdCloudinaryUrl(ad.cloudinaryUrl);
    setAdCloudinaryPublicId(ad.cloudinaryPublicId);
    setAdDuration(ad.durationSec);
    setAdDisplayTarget(ad.displayTarget);
    setAdTargetFloor(ad.targetFloor ?? "");
    setAdSortOrder(ad.sortOrder);
    setAdActive(ad.active);
  }

  async function handleSaveKioskSettings() {
    const promise = dispatch(updateAdminKioskConfig(kioskForm)).unwrap();
    toast.promise(promise, {
      loading: "Saving kiosk configuration...",
      success: "Kiosk configuration updated",
      error: (err: string) => err,
    });
    try {
      await promise;
      setKioskDraft({});
    } catch {
      // Error toast already handled by toast.promise
    }
  }

  async function handleSaveTvSettings() {
    const promise = dispatch(updateAdminTvConfig(tvForm)).unwrap();
    toast.promise(promise, {
      loading: "Saving TV display settings...",
      success: "TV display settings updated",
      error: (err: string) => err,
    });
    try {
      await promise;
      setTvDraft({});
    } catch {
      // Error toast already handled by toast.promise
    }
  }

  async function handleAdFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      toast.error("Please select a valid image or video file.");
      return;
    }

    const promise = dispatch(uploadAdminAdMedia(file)).unwrap();
    toast.promise(promise, {
      loading: "Uploading media to Cloudinary...",
      success: "Media uploaded",
      error: (err: string) => err,
    });

    try {
      const uploaded = await promise;
      setAdCloudinaryUrl(uploaded.cloudinaryUrl);
      setAdCloudinaryPublicId(uploaded.cloudinaryPublicId);
      setAdMediaType(uploaded.mediaType);
      if (!adTitle.trim()) {
        setAdTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    } catch {
      // Error toast already handled by toast.promise
    }
  }

  async function handleSubmitAd(e: FormEvent) {
    e.preventDefault();
    if (!adTitle.trim()) {
      toast.error("Please enter an advertisement title.");
      return;
    }
    if (!adCloudinaryUrl.trim() || !adCloudinaryPublicId.trim()) {
      toast.error("Please upload an image or video first.");
      return;
    }

    const normalizedDuration = Math.min(120, Math.max(3, Number(adDuration) || 10));
    const normalizedSortOrder = Math.max(0, Number(adSortOrder) || 0);

    const resolvedTargetFloor =
      adDisplayTarget === "floor" ? adTargetFloor.trim() || null : null;

    if (editingAdId) {
      const promise = dispatch(
        updateAdminAd({
          id: editingAdId,
          payload: {
            title: adTitle.trim(),
            mediaType: adMediaType,
            cloudinaryPublicId: adCloudinaryPublicId,
            cloudinaryUrl: adCloudinaryUrl,
            durationSec: normalizedDuration,
            displayTarget: adDisplayTarget,
            targetFloor: resolvedTargetFloor,
            active: adActive,
            sortOrder: normalizedSortOrder,
          },
        }),
      ).unwrap();

      toast.promise(promise, {
        loading: "Updating advertisement...",
        success: "Advertisement updated",
        error: (err: string) => err,
      });

      try {
        const updated = await promise;
        setSelectedAdId(updated.id);
        resetAdForm();
      } catch {
        // Error toast already handled by toast.promise
      }
      return;
    }

    const promise = dispatch(
      createAdminAd({
        title: adTitle.trim(),
        mediaType: adMediaType,
        cloudinaryPublicId: adCloudinaryPublicId,
        cloudinaryUrl: adCloudinaryUrl,
        durationSec: normalizedDuration,
        displayTarget: adDisplayTarget,
        targetFloor: resolvedTargetFloor,
        active: adActive,
        sortOrder: normalizedSortOrder,
      }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Creating advertisement...",
      success: "Advertisement created",
      error: (err: string) => err,
    });

    try {
      const created = await promise;
      setSelectedAdId(created.id);
      resetAdForm();
    } catch {
      // Error toast already handled by toast.promise
    }
  }

  async function handleToggleAd(ad: AdItem) {
    const promise = dispatch(
      toggleAdminAdStatus({ id: ad.id, active: !ad.active }),
    ).unwrap();
    toast.promise(promise, {
      loading: "Updating advertisement status...",
      success: ad.active ? "Advertisement paused" : "Advertisement activated",
      error: (err: string) => err,
    });
    await promise.catch(() => undefined);
  }

  async function handleDeleteAd(ad: AdItem) {
    const promise = dispatch(deleteAdminAd(ad.id)).unwrap();
    toast.promise(promise, {
      loading: "Deleting advertisement...",
      success: "Advertisement deleted",
      error: (err: string) => err,
    });

    try {
      await promise;
      if (editingAdId === ad.id) {
        resetAdForm();
      }
      if (selectedAdId === ad.id) {
        setSelectedAdId("");
      }
    } catch {
      // Error toast already handled by toast.promise
    }
  }

  function resetBottomTextForm() {
    setEditingBottomTextId(null);
    setBottomTextValue("");
    setBottomTextTarget("all");
    setBottomTextFloor("");
    setBottomTextActive(true);
  }

  function populateBottomTextForEdit(item: AdBottomTextItem) {
    setEditingBottomTextId(item.id);
    setBottomTextValue(item.text);
    setBottomTextTarget(item.displayTarget);
    setBottomTextFloor(item.targetFloor ?? "");
    setBottomTextActive(item.active);
  }

  async function handleSubmitBottomText(e: FormEvent) {
    e.preventDefault();
    if (!bottomTextValue.trim()) {
      toast.error("Please enter bottom screen text.");
      return;
    }

    const resolvedBottomTargetFloor =
      bottomTextTarget === "floor" ? bottomTextFloor.trim() || null : null;

    if (editingBottomTextId) {
      const promise = dispatch(
        updateAdminBottomText({
          id: editingBottomTextId,
          payload: {
            text: bottomTextValue.trim(),
            displayTarget: bottomTextTarget,
            targetFloor: resolvedBottomTargetFloor,
            active: bottomTextActive,
          },
        }),
      ).unwrap();

      toast.promise(promise, {
        loading: "Updating screen text...",
        success: "Screen text updated",
        error: (err: string) => err,
      });

      try {
        await promise;
        resetBottomTextForm();
      } catch {
        // Error toast already handled by toast.promise
      }
      return;
    }

    const promise = dispatch(
      createAdminBottomText({
        text: bottomTextValue.trim(),
        displayTarget: bottomTextTarget,
        targetFloor: resolvedBottomTargetFloor,
        active: bottomTextActive,
      }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Adding screen text...",
      success: "Screen text added",
      error: (err: string) => err,
    });

    try {
      await promise;
      resetBottomTextForm();
    } catch {
      // Error toast already handled by toast.promise
    }
  }

  async function handleToggleBottomText(item: AdBottomTextItem) {
    const promise = dispatch(
      updateAdminBottomText({
        id: item.id,
        payload: { active: !item.active },
      }),
    ).unwrap();
    toast.promise(promise, {
      loading: "Updating screen text status...",
      success: item.active ? "Screen text paused" : "Screen text activated",
      error: (err: string) => err,
    });
    await promise.catch(() => undefined);
  }

  async function handleDeleteBottomText(item: AdBottomTextItem) {
    const promise = dispatch(deleteAdminBottomText(item.id)).unwrap();
    toast.promise(promise, {
      loading: "Deleting screen text...",
      success: "Screen text deleted",
      error: (err: string) => err,
    });

    try {
      await promise;
      if (editingBottomTextId === item.id) {
        resetBottomTextForm();
      }
    } catch {
      // Error toast already handled by toast.promise
    }
  }

  return (
    <AdminShell
      title="Kiosk & TV Display Management"
      subtitle="Configure self-service check-in kiosks, waiting-room TV boards, and advertisement playlists"
      actions={
        activeTab === "kiosk" ? (
          <button
            type="button"
            disabled={savingKiosk || loadingKiosk}
            onClick={handleSaveKioskSettings}
            className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] disabled:opacity-50 text-white text-[13px] font-medium tactile-press"
          >
            {savingKiosk ? "Saving..." : "Save & Publish"}
          </button>
        ) : activeTab === "tv" ? (
          <button
            type="button"
            disabled={savingTv || loadingTv}
            onClick={handleSaveTvSettings}
            className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] disabled:opacity-50 text-white text-[13px] font-medium tactile-press"
          >
            {savingTv ? "Saving..." : "Save & Publish"}
          </button>
        ) : null
      }
    >
      {/* Segmented Tab Control */}
      <div className="inline-flex flex-wrap p-1 bg-white rounded-xl mb-4 gap-1">
        {[
          { id: "kiosk" as const, label: "Self-Service Kiosk" },
          { id: "tv" as const, label: "TV Waiting-Room Display" },
          { id: "ads" as const, label: "Ads Management" },
          { id: "floor" as const, label: "Floor Management" },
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
          {/* Kiosk Settings */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <section className="bg-white rounded-2xl p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-[18px] font-medium text-[#141418]">
                    Self-Service Display Status
                  </h2>
                  <p className="text-[12px] text-[#71717A]">
                    Control whether the public <span className="font-mono">/</span> kiosk screen accepts check-ins
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill
                    label={kioskForm.kioskDisplayEnabled ? "Online" : "Offline"}
                    tone={kioskForm.kioskDisplayEnabled ? "positive" : "neutral"}
                  />
                  <ToggleButton
                    checked={kioskForm.kioskDisplayEnabled}
                    disabled={loadingKiosk || savingKiosk}
                    ariaLabel="Toggle Self-Service Kiosk Display"
                    onToggle={() =>
                      updateKioskField(
                        "kioskDisplayEnabled",
                        !kioskForm.kioskDisplayEnabled,
                      )
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Kiosk Offline Message
                </label>
                <textarea
                  rows={2}
                  value={kioskForm.kioskOfflineMessage}
                  onChange={(e) =>
                    updateKioskField("kioskOfflineMessage", e.target.value)
                  }
                  placeholder="Displayed on / when Self-Service Kiosk is turned OFF"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66] resize-y"
                />
              </div>
            </section>
          </div>

          {/* Kiosk Live Preview */}
          <div className="lg:col-span-5">
            <KioskPreviewCard />
          </div>
        </div>
      ) : activeTab === "tv" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* TV Settings */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <section className="bg-white rounded-2xl p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-medium text-[#141418]">
                    TV Waiting-Room Display Status
                  </h2>
                  <p className="text-[12px] text-[#71717A]">
                    Master and per-screen ON/OFF controls for{" "}
                    <span className="font-mono">/reception-token</span> and{" "}
                    <span className="font-mono">/doctor-token</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill
                    label={tvForm.tvDisplayEnabled ? "Online" : "Offline"}
                    tone={tvForm.tvDisplayEnabled ? "positive" : "neutral"}
                  />
                  <ToggleButton
                    checked={tvForm.tvDisplayEnabled}
                    disabled={loadingTv || savingTv}
                    ariaLabel="Toggle Master TV Display"
                    onToggle={() =>
                      updateTvField("tvDisplayEnabled", !tvForm.tvDisplayEnabled)
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F7F8]">
                  <div>
                    <div className="text-[13px] font-medium text-[#141418]">
                      Reception TV
                    </div>
                    <div className="text-[11px] font-mono text-[#71717A]">
                      /reception-token
                    </div>
                  </div>
                  <ToggleButton
                    checked={tvForm.receptionTvEnabled}
                    ariaLabel="Toggle Reception TV"
                    onToggle={() =>
                      updateTvField("receptionTvEnabled", !tvForm.receptionTvEnabled)
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F7F8]">
                  <div>
                    <div className="text-[13px] font-medium text-[#141418]">
                      Doctor TV
                    </div>
                    <div className="text-[11px] font-mono text-[#71717A]">
                      /doctor-token
                    </div>
                  </div>
                  <ToggleButton
                    checked={tvForm.doctorTvEnabled}
                    ariaLabel="Toggle Doctor TV"
                    onToggle={() =>
                      updateTvField("doctorTvEnabled", !tvForm.doctorTvEnabled)
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  TV Offline Message
                </label>
                <textarea
                  rows={2}
                  value={tvForm.tvOfflineMessage}
                  onChange={(e) =>
                    updateTvField("tvOfflineMessage", e.target.value)
                  }
                  placeholder="Displayed on TV screens when toggled OFF"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66] resize-y"
                />
              </div>
            </section>
          </div>

          {/* TV Live Preview */}
          <div className="lg:col-span-5">
            <TvPreviewCard />
          </div>
        </div>
      ) : activeTab === "floor" ? (
        <FloorManagementSection />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Add/Edit Ad & Playlist */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <section className="bg-white rounded-2xl p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-[18px] font-medium text-[#141418]">
                  {editingAdId
                    ? "Edit Advertisement"
                    : "Add Advertisement (Image / Video)"}
                </h2>
                {editingAdId && (
                  <button
                    type="button"
                    onClick={resetAdForm}
                    className="px-3 py-1.5 rounded-lg bg-[#F7F7F8] hover:bg-[#E4E4E7] text-[12px] font-medium text-[#52525B]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmitAd} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                      Ad Title
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Enter ad title"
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

                  <div>
                    <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                      Display Screen
                    </label>
                    <select
                      value={adDisplayTarget}
                      onChange={(e) => {
                        const next = e.target.value as AdDisplayTarget;
                        setAdDisplayTarget(next);
                        if (next !== "floor") {
                          setAdTargetFloor("");
                        }
                      }}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                    >
                      <option value="all">All Displays</option>
                      <option value="kiosk">Kiosk</option>
                      <option value="reception">Reception</option>
                      <option value="doctor">Doctor</option>
                      <option value="floor">Floor Display</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={adSortOrder}
                      onChange={(e) => setAdSortOrder(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] tabular-nums focus:outline-none focus:border-[#DB2C66]"
                    />
                  </div>
                </div>

                {adDisplayTarget === "floor" && (
                  <div>
                    <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                      Target Floor
                    </label>
                    <select
                      value={adTargetFloor}
                      onChange={(e) => setAdTargetFloor(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                    >
                      <option value="">All Floors</option>
                      {floorTargetOptions.map((floor) => (
                        <option key={floor} value={floor}>
                          {floor}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {adCloudinaryUrl && (
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F0FDFA] text-[#0F766E] text-[12px]">
                    <span className="truncate font-mono">
                      Uploaded: {adCloudinaryPublicId}
                    </span>
                    <span className="uppercase font-medium shrink-0">
                      {adMediaType}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3">
                    <label
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F7F7F8] hover:bg-[#E4E4E7]/60 text-[13px] font-medium text-[#141418] cursor-pointer ${
                        uploadingMedia ? "opacity-50 pointer-events-none" : ""
                      }`}
                    >
                      <span>
                        {uploadingMedia
                          ? "Uploading..."
                          : adCloudinaryUrl
                            ? "Replace Image / Video"
                            : "Upload Image / Video"}
                      </span>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        disabled={uploadingMedia}
                        onChange={handleAdFileChange}
                        className="hidden"
                      />
                    </label>

                    <label className="inline-flex items-center gap-2 text-[13px] text-[#52525B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adActive}
                        onChange={(e) => setAdActive(e.target.checked)}
                        className="rounded border-[#E4E4E7] accent-[#0D9488]"
                      />
                      Active immediately
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingAd || uploadingMedia}
                    className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] disabled:opacity-50 text-white text-[13px] font-medium tactile-press"
                  >
                    {savingAd
                      ? editingAdId
                        ? "Updating..."
                        : "Creating..."
                      : editingAdId
                        ? "Update Advertisement"
                        : "Add Advertisement"}
                  </button>
                </div>
              </form>
            </section>

            <section className="bg-white rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-[18px] font-medium text-[#141418]">
                  Ad Playlist ({filteredAds.length})
                </h2>

                <select
                  value={adFilterTarget}
                  onChange={(e) => setAdFilterTarget(e.target.value)}
                  aria-label="Filter advertisements by display screen"
                  className="px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-[12px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                >
                  <option value="all_filter">All Screens</option>
                  <option value="all">Target: All Displays</option>
                  <option value="kiosk">Target: Kiosk</option>
                  <option value="reception">Target: Reception</option>
                  <option value="doctor">Target: Doctor</option>
                  <option value="floor">Target: Floor Display (All)</option>
                  {floorTargetOptions.map((floor) => (
                    <option key={floor} value={`floor:${floor}`}>
                      Target: Floor — {floor}
                    </option>
                  ))}
                </select>
              </div>

              {loadingAds && ads.length === 0 ? (
                <div className="p-8 rounded-xl bg-[#F7F7F8] flex justify-center">
                  <HeartbeatLoader color="#ec4899" />
                </div>
              ) : filteredAds.length === 0 ? (
                <div className="p-8 rounded-xl bg-[#F7F7F8] text-center text-[13px] text-[#71717A]">
                  No advertisements found. Upload an image or video above to add one.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {filteredAds.map((ad) => {
                    const isMutating = mutatingAdIds.includes(ad.id);
                    return (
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
                                src={ad.cloudinaryUrl}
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
                            <div className="text-[12px] text-[#71717A]">
                              {ad.mediaType.toUpperCase()} • {ad.durationSec}s •{" "}
                              {formatDisplayTargetLabel(
                                ad.displayTarget,
                                ad.targetFloor,
                              )}
                            </div>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-2.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <StatusPill
                            label={ad.active ? "Active" : "Paused"}
                            tone={ad.active ? "positive" : "neutral"}
                          />
                          <ToggleButton
                            checked={ad.active}
                            disabled={isMutating}
                            ariaLabel={`Toggle ${ad.title}`}
                            onToggle={() => handleToggleAd(ad)}
                          />
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => populateAdForEdit(ad)}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#141418] disabled:opacity-50 text-[12px] font-medium text-[#141418]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => handleDeleteAd(ad)}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#DC2626] disabled:opacity-50 text-[12px] font-medium text-[#DC2626]"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Bottom Ads Screen Text Management */}
            <section className="bg-white rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-[18px] font-medium text-[#141418]">
                    Bottom Screen Text ({bottomTexts.length})
                  </h2>
                  <p className="text-[12px] text-[#71717A] mt-0.5">
                    Shown at the bottom of the selected display screen(s)
                  </p>
                </div>
                {editingBottomTextId && (
                  <button
                    type="button"
                    onClick={resetBottomTextForm}
                    className="text-[12px] font-medium text-[#DB2C66] hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmitBottomText} className="space-y-4 mb-6">
                <div>
                  <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                    Ads Screen Text
                  </label>
                  <textarea
                    rows={2}
                    value={bottomTextValue}
                    onChange={(e) => setBottomTextValue(e.target.value)}
                    placeholder="e.g., Welcome to Metro Starcare Clinic — Please keep your token ready"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66] resize-y"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={bottomTextTarget}
                      onChange={(e) => {
                        const next = e.target.value as AdDisplayTarget;
                        setBottomTextTarget(next);
                        if (next !== "floor") {
                          setBottomTextFloor("");
                        }
                      }}
                      aria-label="Select display screen for bottom text"
                      className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                    >
                      <option value="all">All Displays</option>
                      <option value="kiosk">Kiosk</option>
                      <option value="reception">Reception</option>
                      <option value="doctor">Doctor</option>
                      <option value="floor">Floor Display</option>
                    </select>

                    {bottomTextTarget === "floor" && (
                      <select
                        value={bottomTextFloor}
                        onChange={(e) => setBottomTextFloor(e.target.value)}
                        aria-label="Select target floor for bottom text"
                        className="px-3 py-2 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                      >
                        <option value="">All Floors</option>
                        {floorTargetOptions.map((floor) => (
                          <option key={floor} value={floor}>
                            {floor}
                          </option>
                        ))}
                      </select>
                    )}

                    <label className="inline-flex items-center gap-2 text-[13px] text-[#52525B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bottomTextActive}
                        onChange={(e) => setBottomTextActive(e.target.checked)}
                        className="rounded border-[#E4E4E7] accent-[#0D9488]"
                      />
                      Active immediately
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingBottomText}
                    className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] disabled:opacity-50 text-white text-[13px] font-medium tactile-press"
                  >
                    {savingBottomText
                      ? editingBottomTextId
                        ? "Updating..."
                        : "Adding..."
                      : editingBottomTextId
                        ? "Update Screen Text"
                        : "Add Screen Text"}
                  </button>
                </div>
              </form>

              {loadingBottomTexts && bottomTexts.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#F7F7F8] flex justify-center">
                  <HeartbeatLoader color="#ec4899" />
                </div>
              ) : bottomTexts.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#F7F7F8] text-center text-[13px] text-[#71717A]">
                  No bottom screen texts added yet.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {bottomTexts.map((item) => {
                    const isMutating = mutatingBottomTextIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F7F8]"
                      >
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium text-[#141418] break-words">
                            {item.text}
                          </div>
                          <div className="text-[12px] text-[#71717A] mt-0.5">
                            Screen:{" "}
                            {formatDisplayTargetLabel(
                              item.displayTarget,
                              item.targetFloor,
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <StatusPill
                            label={item.active ? "Active" : "Paused"}
                            tone={item.active ? "positive" : "neutral"}
                          />
                          <ToggleButton
                            checked={item.active}
                            disabled={isMutating}
                            ariaLabel={`Toggle bottom text ${item.id}`}
                            onToggle={() => handleToggleBottomText(item)}
                          />
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => populateBottomTextForEdit(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#141418] disabled:opacity-50 text-[12px] font-medium text-[#141418]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => handleDeleteBottomText(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#DC2626] disabled:opacity-50 text-[12px] font-medium text-[#DC2626]"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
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
                          src={previewAd.cloudinaryUrl}
                          alt={previewAd.title}
                          className="max-h-[240px] w-full object-contain"
                        />
                      ) : (
                        <video
                          key={previewAd.cloudinaryUrl}
                          src={previewAd.cloudinaryUrl}
                          controls
                          muted
                          className="max-h-[240px] w-full object-contain"
                        />
                      )}
                    </div>
                    <div className="mt-3 flex flex-col gap-1 text-white">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium truncate">
                          {previewAd.title}
                        </span>
                        <span className="text-[11px] font-mono text-white/70 tabular-nums shrink-0 ml-2">
                          {previewAd.durationSec}s
                        </span>
                      </div>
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
