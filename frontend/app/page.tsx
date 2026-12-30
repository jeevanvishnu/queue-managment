"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { PublicAdCarousel } from "@/components/display/PublicAdCarousel";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  clearIssuedKioskToken,
  fetchPublicKioskDisplay,
  issuePublicKioskToken,
} from "@/lib/store/slices/kioskDisplaySlice";
import type { VisitType } from "@/lib/types";
import { createClinicWsClient } from "@/lib/wsClient";

const UAE_MOBILE_REGEX = /^\+9715\d{8}$/;

function normalizeUaeMobile(value: string): string {
  return value.trim().replace(/\s+/g, "");
}

export default function PublicKioskPage() {
  const dispatch = useAppDispatch();
  const { data, issuedToken, loading, issuing } = useAppSelector(
    (state) => state.kioskDisplay,
  );

  const [selectedVisitType, setSelectedVisitType] = useState<VisitType>("Walk-in");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");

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
        }
      },
    });
    wsClient.connect();
    return () => {
      wsClient.disconnect();
    };
  }, [dispatch]);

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

  function handleReset() {
    setName("");
    setMobile("");
    dispatch(clearIssuedKioskToken());
  }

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
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="text-center mb-1">
                <h1 className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
                  Get Your Queue Token
                </h1>
                <p className="text-[13px] text-[#71717A] mt-1">
                  Select visit type and enter your details
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7F7F8] rounded-xl">
                <button
                  type="button"
                  disabled={issuing}
                  onClick={() => setSelectedVisitType("Walk-in")}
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
                  onClick={() => window.print()}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white font-sans text-[13px] font-medium tactile-press"
                >
                  Print Token
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#141418] hover:bg-[#27272A] text-white font-sans text-[13px] font-medium tactile-press"
                >
                  Generate Another Token
                </button>
              </div>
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
