"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { PublicAdCarousel } from "@/components/display/PublicAdCarousel";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  clearIssuedKioskToken,
  fetchKioskAppointmentDoctors,
  fetchPublicKioskDisplay,
  issuePublicKioskToken,
  verifyKioskAppointment,
} from "@/lib/store/slices/kioskDisplaySlice";
import type { KioskAppointmentDoctor, VisitType } from "@/lib/types";
import { createClinicWsClient } from "@/lib/wsClient";

const UAE_MOBILE_REGEX = /^\+9715\d{8}$/;

function normalizeUaeMobile(value: string): string {
  return value.trim().replace(/\s+/g, "");
}

export default function PublicKioskPage() {
  const dispatch = useAppDispatch();
  const {
    data,
    appointmentDoctors,
    issuedToken,
    loading,
    appointmentLoading,
    issuing,
  } = useAppSelector((state) => state.kioskDisplay);

  const [selectedVisitType, setSelectedVisitType] = useState<VisitType>("Walk-in");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [selectedSlotTime, setSelectedSlotTime] = useState<string | null>(null);
  const [appointmentMobile, setAppointmentMobile] = useState("");
  const [printing, setPrinting] = useState(false);
  const [resetCountdown, setResetCountdown] = useState<number | null>(null);

  useEffect(() => {
    void dispatch(fetchPublicKioskDisplay())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });

    const wsClient = createClinicWsClient({
      onMessage: (message) => {
        if (
          message.event === "kiosk:config_updated" ||
          message.event === "ads:updated"
        ) {
          void dispatch(fetchPublicKioskDisplay());
        } else if (message.event === "appointments:updated") {
          void dispatch(fetchKioskAppointmentDoctors());
        }
      },
    });
    wsClient.connect();
    return () => {
      wsClient.disconnect();
    };
  }, [dispatch]);

  useEffect(() => {
    if (selectedVisitType === "Appointment") {
      void dispatch(fetchKioskAppointmentDoctors())
        .unwrap()
        .catch((message: string) => {
          toast.error(message);
        });
    }
  }, [dispatch, selectedVisitType]);

  const displayEnabled = data ? data.displayEnabled : true;

  const activeVisitType: VisitType = selectedVisitType;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter your full name.");
      return;
    }

    const normalizedMobile = normalizeUaeMobile(`+971${mobile}`);
    if (!UAE_MOBILE_REGEX.test(normalizedMobile)) {
      toast.error(
        "Please enter a valid 9-digit UAE mobile number starting with 5.",
      );
      return;
    }

    const promise = dispatch(
      issuePublicKioskToken({
        patientName: name.trim(),
        mobile: normalizedMobile,
        visitType: activeVisitType,
      }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Generating token...",
      success: (result) => `Token ${result.token.tokenNumber} issued`,
      error: (err: string) => err,
    });

    await promise.catch(() => undefined);
  }

  const handleReset = useCallback(() => {
    setName("");
    setMobile("");
    setSelectedDoctorId(null);
    setSelectedSlotTime(null);
    setAppointmentMobile("");
    setPrinting(false);
    setResetCountdown(null);
    dispatch(clearIssuedKioskToken());
  }, [dispatch]);

  useEffect(() => {
    if (resetCountdown === null) return;

    const timer = window.setTimeout(() => {
      if (resetCountdown <= 1) {
        handleReset();
      } else {
        setResetCountdown(resetCountdown - 1);
      }
    }, 1000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [resetCountdown, handleReset]);

  function handlePrintToken() {
    if (printing) return;
    setPrinting(true);
    setResetCountdown(10);
    window.print();
    window.setTimeout(() => {
      setPrinting(false);
    }, 2000);
  }

  async function handleVerifyAppointment(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedDoctorId || !selectedSlotTime) {
      toast.error("Please select your doctor and booked appointment slot.");
      return;
    }

    const normalizedMobile = normalizeUaeMobile(`+971${appointmentMobile}`);
    if (!UAE_MOBILE_REGEX.test(normalizedMobile)) {
      toast.error(
        "Please enter a valid 9-digit UAE mobile number starting with 5.",
      );
      return;
    }

    const promise = dispatch(
      verifyKioskAppointment({
        doctorId: selectedDoctorId,
        slotTime: selectedSlotTime,
        mobile: normalizedMobile,
      }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Verifying appointment...",
      success: (result) =>
        `Appointment verified — Token ${result.token.tokenNumber} issued`,
      error: (err: string) => err,
    });

    await promise.catch(() => undefined);
  }

  const selectedDoctor: KioskAppointmentDoctor | null =
    appointmentDoctors?.doctors.find((doc) => doc.id === selectedDoctorId) ?? null;

  if (data && !displayEnabled) {
    return (
      <div className="min-h-screen w-full bg-[#F7F7F8] flex items-center justify-center p-6">
        <div className="w-full max-w-[520px] bg-white rounded-2xl p-8 text-center shadow-sm border border-[#E4E4E7]">
          <div className="flex justify-center mb-5">
            <Image
              src="/Starcare_Logo.png"
              alt="Metro Starcare, Dubai, UAE"
              width={170}
              height={72}
              className="h-14 w-auto object-contain"
              priority
            />
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4F4F5] text-[#52525B] text-[12px] font-medium mb-4">
            Kiosk Offline
          </span>
          <h1 className="text-[22px] font-semibold text-[#141418]">
            Metro Starcare
          </h1>
          <p className="mt-3 text-[15px] text-[#52525B] leading-relaxed">
            {data.offlineMessage}
          </p>
        </div>
      </div>
    );
  }

  const ads = data?.ads ?? [];
  const bottomTexts = data?.bottomTexts ?? [];
  const hasAds = ads.length > 0 || bottomTexts.length > 0;

  return (
    <div
      className={`min-h-screen w-full grid grid-cols-1 bg-white ${
        hasAds ? "lg:grid-cols-2" : ""
      }`}
    >
      {/* Left Side: Self-Service Queue Token Portal */}
      <section
        className={`bg-[#F7F7F8] flex items-center justify-center p-4 sm:p-6 ${
          hasAds ? "border-b-2 lg:border-b-0 lg:border-r-2 border-black" : ""
        }`}
      >
        <div className="w-full max-w-[420px] bg-white rounded-2xl p-6 sm:p-7">
          {/* Centered Clinic Logo */}
          <div className="flex flex-col items-center text-center mb-5">
            <Image
              src="/Starcare_Logo.png"
              alt="Metro Starcare, Dubai, UAE"
              width={160}
              height={68}
              className="h-12 w-auto object-contain mb-2"
              priority
            />
            {issuedToken && (
              <>
                <div className="text-[16px] font-semibold text-[#141418] tracking-[-0.01em]">
                  Metro Starcare
                </div>
                <div className="text-[12px] text-[#71717A]">Dubai, UAE</div>
              </>
            )}
          </div>

          {loading && !data ? (
            <div className="py-10 flex justify-center">
              <HeartbeatLoader color="#ec4899" />
            </div>
          ) : !issuedToken ? (
            <div className="flex flex-col gap-4">
              <div className="text-center mb-1">
                <h1 className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
                  Get Your Queue Token
                </h1>
                <p className="text-[13px] text-[#71717A] mt-1">
                  {activeVisitType === "Walk-in"
                    ? "Select visit type and enter your details"
                    : "Select your doctor and booked slot to verify"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7F7F8] rounded-xl">
                <button
                  type="button"
                  disabled={issuing}
                  onClick={() => {
                    setSelectedVisitType("Walk-in");
                    setSelectedDoctorId(null);
                    setSelectedSlotTime(null);
                  }}
                  className={`py-2.5 px-3 rounded-lg text-[13px] font-medium tactile-press disabled:opacity-40 ${
                    activeVisitType === "Walk-in"
                      ? "bg-[#DB2C66] text-white"
                      : "text-[#52525B] hover:text-[#141418]"
                  }`}
                >
                  Walk-in
                </button>
                <button
                  type="button"
                  disabled={issuing}
                  onClick={() => setSelectedVisitType("Appointment")}
                  className={`py-2.5 px-3 rounded-lg text-[13px] font-medium tactile-press disabled:opacity-40 ${
                    activeVisitType === "Appointment"
                      ? "bg-[#0D9488] text-white"
                      : "text-[#52525B] hover:text-[#141418]"
                  }`}
                >
                  Appointment
                </button>
              </div>

              {activeVisitType === "Walk-in" ? (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <div>
                    <label
                      htmlFor="patient-name"
                      className="block text-[12px] font-medium text-[#52525B] mb-1.5"
                    >
                      Name
                    </label>
                    <input
                      id="patient-name"
                      type="text"
                      required
                      disabled={issuing || !activeVisitType}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] placeholder:text-[#71717A] focus:outline-none focus:border-[#DB2C66]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="patient-mobile"
                      className="block text-[12px] font-medium text-[#52525B] mb-1.5"
                    >
                      Mobile No
                    </label>
                    <div className="flex items-center w-full rounded-lg border border-[#E4E4E7] focus-within:border-[#DB2C66] overflow-hidden bg-white">
                      <span className="px-3 py-2.5 bg-[#F7F7F8] border-r border-[#E4E4E7] text-[14px] font-medium text-[#52525B] select-none tabular-nums">
                        +971
                      </span>
                      <input
                        id="patient-mobile"
                        type="tel"
                        inputMode="numeric"
                        required
                        disabled={issuing || !activeVisitType}
                        value={mobile}
                        onChange={(e) => {
                          const digits = e.target.value
                            .replace(/^\+?971/, "")
                            .replace(/\D/g, "")
                            .slice(0, 9);
                          setMobile(digits);
                        }}
                        placeholder="Enter a mobile number"
                        className="w-full px-3.5 py-2.5 text-[14px] text-[#141418] placeholder:text-[#71717A] tabular-nums focus:outline-none bg-transparent"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={issuing || !activeVisitType}
                    className="mt-1 w-full py-2.5 px-4 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] disabled:opacity-50 text-white text-[14px] font-medium tactile-press"
                  >
                    {issuing ? "Issuing Token..." : "Get Token"}
                  </button>
                </form>
              ) : appointmentLoading && !appointmentDoctors ? (
                <div className="py-8 flex justify-center">
                  <HeartbeatLoader color="#0D9488" />
                </div>
              ) : !selectedDoctor ? (
                <div className="flex flex-col gap-2.5">
                  <div className="text-[12px] font-medium text-[#52525B]">
                    Select Appointment Doctor
                  </div>
                  {!appointmentDoctors || appointmentDoctors.doctors.length === 0 ? (
                    <div className="px-3.5 py-4 rounded-xl bg-[#F7F7F8] text-center text-[13px] text-[#71717A]">
                      No doctors are currently accepting appointments today.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                      {appointmentDoctors.doctors.map((doc) => {
                        const bookedCount = doc.slots.filter(
                          (s) => s.status === "Booked",
                        ).length;
                        return (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => {
                              setSelectedDoctorId(doc.id);
                              setSelectedSlotTime(null);
                              setAppointmentMobile("");
                            }}
                            className="w-full text-left px-3.5 py-3 rounded-xl border border-[#E4E4E7] hover:border-[#0D9488] bg-white transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[14px] font-medium text-[#141418]">
                                {doc.name}
                              </span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F0FDFA] text-[#0F766E]">
                                {bookedCount} booked
                              </span>
                            </div>
                            <div className="text-[12px] text-[#71717A] mt-0.5">
                              {doc.specialty} • {doc.room} • {doc.shiftHours}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : !selectedSlotTime ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[14px] font-medium text-[#141418]">
                        {selectedDoctor.name}
                      </div>
                      <div className="text-[11px] text-[#71717A]">
                        {selectedDoctor.specialty} • {selectedDoctor.shiftHours}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDoctorId(null);
                        setSelectedSlotTime(null);
                      }}
                      className="text-[12px] font-medium text-[#0D9488] hover:underline"
                    >
                      Change Doctor
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-[#71717A]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#0D9488] inline-block" />
                      Booked (Tap to verify)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#F4F4F5] border border-[#E4E4E7] inline-block" />
                      Available
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                    {selectedDoctor.slots.map((slot) => {
                      const isBookedWaiting = slot.status === "Booked";
                      const isCheckedIn = slot.status === "Checked-In";
                      return (
                        <button
                          key={slot.slotTime}
                          type="button"
                          disabled={!isBookedWaiting}
                          onClick={() => setSelectedSlotTime(slot.slotTime)}
                          className={`py-2 px-2 rounded-lg text-[12px] font-medium tabular-nums border transition-colors ${
                            isBookedWaiting
                              ? "bg-[#F0FDFA] text-[#0F766E] border-[#0D9488] hover:bg-[#0D9488] hover:text-white"
                              : isCheckedIn
                                ? "bg-[#F4F4F5] text-[#71717A] border-[#E4E4E7] cursor-not-allowed"
                                : "bg-[#F7F7F8] text-[#A1A1AA] border-[#E4E4E7] cursor-not-allowed"
                          }`}
                        >
                          <div>{slot.slotTime}</div>
                          <div className="text-[10px] font-normal">
                            {isBookedWaiting
                              ? "Booked"
                              : isCheckedIn
                                ? "Checked In"
                                : "Available"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleVerifyAppointment}
                  className="flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F0FDFA] border border-[#99F6E4]">
                    <div>
                      <div className="text-[13px] font-medium text-[#0F766E]">
                        {selectedDoctor.name}
                      </div>
                      <div className="text-[12px] text-[#0F766E]/80 tabular-nums">
                        Slot: {selectedSlotTime} • {selectedDoctor.room}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlotTime(null);
                        setAppointmentMobile("");
                      }}
                      className="text-[12px] font-medium text-[#0F766E] hover:underline"
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="appointment-mobile"
                      className="block text-[12px] font-medium text-[#52525B] mb-1.5"
                    >
                      Enter Booked Mobile No
                    </label>
                    <div className="flex items-center w-full rounded-lg border border-[#E4E4E7] focus-within:border-[#0D9488] overflow-hidden bg-white">
                      <span className="px-3 py-2.5 bg-[#F7F7F8] border-r border-[#E4E4E7] text-[14px] font-medium text-[#52525B] select-none tabular-nums">
                        +971
                      </span>
                      <input
                        id="appointment-mobile"
                        type="tel"
                        inputMode="numeric"
                        required
                        disabled={issuing}
                        value={appointmentMobile}
                        onChange={(e) => {
                          const digits = e.target.value
                            .replace(/^\+?971/, "")
                            .replace(/\D/g, "")
                            .slice(0, 9);
                          setAppointmentMobile(digits);
                        }}
                        placeholder="Enter booked mobile number"
                        className="w-full px-3.5 py-2.5 text-[14px] text-[#141418] placeholder:text-[#71717A] tabular-nums focus:outline-none bg-transparent"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={issuing}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-50 text-white text-[14px] font-medium tactile-press"
                  >
                    {issuing ? "Verifying..." : "Verify & Generate Token"}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="flex flex-col font-mono text-[#141418]">
              <div className="flex items-baseline justify-between text-[13px]">
                <span className="font-semibold">
                  TOKEN# {issuedToken.tokenNumber}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-sans font-medium ${
                    issuedToken.visitType === "Walk-in"
                      ? "bg-[#FDF2F6] text-[#BE1F54]"
                      : "bg-[#F0FDFA] text-[#0F766E]"
                  }`}
                >
                  {issuedToken.visitType}
                </span>
              </div>

              <div className="flex items-center justify-between text-[12px] text-[#52525B] tabular-nums mt-1">
                <span>{issuedToken.slotDate ?? "Today"}</span>
                <span>
                  Issued:{" "}
                  {new Date(issuedToken.issuedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>

              <div className="my-3 border-t border-dashed border-[#D4D4D8]" />

              <div className="flex flex-col gap-2 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A]">VISIT TYPE</span>
                  <span className="font-medium">{issuedToken.visitType}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A]">CURRENT STAGE</span>
                  <span className="font-medium">{issuedToken.stage}</span>
                </div>
              </div>

              <div className="my-3 border-t border-[#141418]/20" />

              <div className="flex items-baseline justify-between py-1">
                <span className="text-[13px] font-semibold">TOKEN NO</span>
                <span className="text-[28px] font-semibold tracking-[-0.02em] text-[#DB2C66] tabular-nums leading-none">
                  {issuedToken.tokenNumber}
                </span>
              </div>

              <div className="my-3 border-t border-[#141418]/20" />

              <div className="text-center font-sans my-2">
                <div className="text-[14px] font-medium text-[#141418]">
                  Thank You For Your Visit
                </div>
                <p className="text-[12px] text-[#52525B] mt-0.5">
                  Please wait in the lounge &amp; keep for your record.
                </p>
              </div>

              <div className="my-3 border-t border-dashed border-[#D4D4D8]" />

              <div className="text-center font-sans text-[11px] text-[#71717A] leading-relaxed mb-5">
                <div>Metro Starcare, Dubai, UAE</div>
                <div>www.metrostarcare.ae • info@metrostarcare.ae</div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 print:hidden">
                <button
                  type="button"
                  disabled={printing}
                  onClick={handlePrintToken}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] disabled:opacity-60 text-white font-sans text-[13px] font-medium tactile-press"
                >
                  {printing ? "Printing..." : "Print Token"}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#141418] hover:bg-[#27272A] text-white font-sans text-[13px] font-medium tactile-press"
                >
                  Generate Another Token
                </button>
              </div>
              {resetCountdown !== null && (
                <p className="mt-3 text-center font-sans text-[12px] text-[#71717A] tabular-nums print:hidden">
                  Returning to main screen in {resetCountdown}s...
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Right Side: Ads Running Full-Screen on Black Background */}
      {hasAds && (
        <aside
          aria-label="Clinic Promotions"
          className="print:hidden bg-black h-[360px] lg:h-screen lg:sticky lg:top-0 overflow-hidden"
        >
          <PublicAdCarousel ads={ads} bottomTexts={bottomTexts} />
        </aside>
      )}
    </div>
  );
}
