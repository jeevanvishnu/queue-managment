"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useClinicStore } from "@/components/ClinicProvider";
import { TokenItem, VisitType } from "@/lib/types";

type PortalStep = "entry" | "otp" | "ticket";

const AD_SLIDES = [
  {
    src: "/ads/ad-1.svg",
    alt: "Comprehensive Health Checkup - AED 299 Only",
  },
  {
    src: "/ads/ad-2.svg",
    alt: "Dental and Pediatric Walk-In Clinic",
  },
  {
    src: "/ads/ad-3.svg",
    alt: "Fast Lab Results and In-House Pharmacy",
  },
];

function maskMobile(mobile: string): string {
  const trimmed = mobile.trim();
  if (trimmed.length <= 4) return trimmed;
  return `${"*".repeat(Math.max(0, trimmed.length - 4))}${trimmed.slice(-4)}`;
}

export default function PatientPortalPage() {
  const { issuePatientToken } = useClinicStore();
  const [step, setStep] = useState<PortalStep>("entry");
  const [visitType, setVisitType] = useState<VisitType>("Walk-in");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", ""]);
  const [resendSeconds, setResendSeconds] = useState(30);
  const [error, setError] = useState<string | null>(null);
  const [issuedToken, setIssuedToken] = useState<TokenItem | null>(null);
  const [activeAdIndex, setActiveAdIndex] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const adTimer = setInterval(() => {
      setActiveAdIndex((prev) => (prev + 1) % AD_SLIDES.length);
    }, 5000);
    return () => clearInterval(adTimer);
  }, []);

  useEffect(() => {
    if (step !== "otp" || resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [step, resendSeconds]);

  function handleEntrySubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !mobile.trim()) {
      setError("Please enter your name and mobile number.");
      return;
    }
    setError(null);
    setOtpDigits(["", "", "", ""]);
    setResendSeconds(30);
    setStep("otp");
    setTimeout(() => otpRefs.current[0]?.focus(), 50);
  }

  function handleOtpChange(index: number, rawValue: string) {
    const digit = rawValue.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setError(null);
    if (digit && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;
    event.preventDefault();
    const next = ["", "", "", ""];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    const focusIndex = Math.min(pasted.length, 3);
    otpRefs.current[focusIndex]?.focus();
  }

  function handleOtpSubmit(event: React.FormEvent) {
    event.preventDefault();
    const code = otpDigits.join("");
    if (code.length < 4) {
      setError("Please enter the 4-digit OTP.");
      return;
    }
    setError(null);
    const token = issuePatientToken({
      patientName: name,
      mobile,
      visitType,
    });
    setIssuedToken(token);
    setStep("ticket");
  }

  function handleReset() {
    setName("");
    setMobile("");
    setOtpDigits(["", "", "", ""]);
    setIssuedToken(null);
    setError(null);
    setStep("entry");
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Side: Queue Token Portal */}
      <section className="bg-[#F7F7F8] border-b-2 lg:border-b-0 lg:border-r-2 border-black flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[420px] bg-white rounded-2xl p-6 sm:p-7">
        {/* Centered Clinic Logo */}
        <div className="flex flex-col items-center text-center mb-5">
          <Image
            src="/logo.webp"
            alt="Metro Starcare, Dubai, UAE"
            width={160}
            height={68}
            className="h-12 w-auto object-contain mb-2"
            priority
          />
          {step === "ticket" && (
            <>
              <div className="text-[16px] font-semibold text-[#141418] tracking-[-0.01em]">
                Metro Starcare
              </div>
              <div className="text-[12px] text-[#71717A]">
                Dubai, UAE
              </div>
            </>
          )}
        </div>

        {/* Step 1: Name + Mobile + Walk-in / Appointment */}
        {step === "entry" && (
          <form onSubmit={handleEntrySubmit} className="flex flex-col gap-4">
            <div className="text-center mb-1">
              <h1 className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
                Get Your Queue Token
              </h1>
              <p className="text-[13px] text-[#71717A] mt-1">
                Select visit type and enter your details
              </p>
            </div>

            {/* Walk-in / Appointment Selector */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7F7F8] rounded-xl">
              <button
                type="button"
                onClick={() => setVisitType("Walk-in")}
                className={`py-2.5 px-3 rounded-lg text-[13px] font-medium tactile-press ${
                  visitType === "Walk-in"
                    ? "bg-[#DB2C66] text-white"
                    : "text-[#52525B] hover:text-[#141418]"
                }`}
              >
                Walk-in
              </button>
              <button
                type="button"
                onClick={() => setVisitType("Appointment")}
                className={`py-2.5 px-3 rounded-lg text-[13px] font-medium tactile-press ${
                  visitType === "Appointment"
                    ? "bg-[#0D9488] text-white"
                    : "text-[#52525B] hover:text-[#141418]"
                }`}
              >
                Appointment
              </button>
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-lg bg-[#FDF2F6] text-[#BE1F54] text-[12px] font-medium">
                {error}
              </div>
            )}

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
              <input
                id="patient-mobile"
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+971 50 000 0000"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] placeholder:text-[#71717A] tabular-nums focus:outline-none focus:border-[#DB2C66]"
              />
            </div>

            <button
              type="submit"
              className="mt-1 w-full py-2.5 px-4 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[14px] font-medium tactile-press"
            >
              Submit
            </button>
          </form>
        )}

        {/* Step 2: 4-Digit OTP Verification */}
        {step === "otp" && (
          <form onSubmit={handleOtpSubmit} className="flex flex-col gap-4">
            <div className="text-center">
              <h1 className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]">
                Verify Mobile Number
              </h1>
              <p className="text-[13px] text-[#71717A] mt-1 tabular-nums">
                Enter the 4-digit OTP sent to {maskMobile(mobile)}{" "}
                <button
                  type="button"
                  onClick={() => setStep("entry")}
                  className="text-[#DB2C66] font-medium hover:underline ml-1"
                >
                  Change
                </button>
              </p>
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-lg bg-[#FDF2F6] text-[#BE1F54] text-[12px] font-medium text-center">
                {error}
              </div>
            )}

            <div className="flex items-center justify-center gap-3 my-2">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  aria-label={`OTP digit ${idx + 1}`}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  onPaste={handleOtpPaste}
                  className="w-13 h-14 text-center font-mono text-[22px] font-medium text-[#141418] tabular-nums rounded-xl border border-[#E4E4E7] focus:outline-none focus:border-[#DB2C66]"
                />
              ))}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[14px] font-medium tactile-press"
            >
              Submit
            </button>

            <div className="text-center text-[12px] text-[#71717A] tabular-nums">
              {resendSeconds > 0 ? (
                <span>Resend OTP in {resendSeconds}s</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setResendSeconds(30)}
                  className="text-[#0F766E] font-medium hover:underline"
                >
                  Resend OTP
                </button>
              )}
            </div>
          </form>
        )}

        {/* Step 3: Receipt-Style Token Ticket (No Patient Name) */}
        {step === "ticket" && issuedToken && (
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
              <span>Issued: {issuedToken.issuedAt}</span>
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

      {/* Right Side: Ads Running on Black Background */}
      <aside
        aria-label="Clinic Promotions"
        className="print:hidden bg-black min-h-[360px] lg:min-h-screen flex items-center justify-center p-6"
      >
        <div className="relative w-full max-w-[640px] aspect-[4/3] bg-white rounded-xl overflow-hidden shadow-2xl">
          {AD_SLIDES.map((slide, idx) => (
            <div
              key={slide.src}
              className={`absolute inset-0 transition-opacity duration-700 ${
                idx === activeAdIndex ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                priority={idx === 0}
              />
            </div>
          ))}

          {/* Slide Indicators */}
          <div className="absolute bottom-4 right-5 flex items-center gap-2 z-10">
            {AD_SLIDES.map((slide, idx) => (
              <button
                key={slide.src}
                type="button"
                aria-label={`Show ad ${idx + 1}`}
                onClick={() => setActiveAdIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === activeAdIndex
                    ? "w-6 bg-white"
                    : "w-2 bg-white/45 hover:bg-white/75"
                }`}
              />
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
