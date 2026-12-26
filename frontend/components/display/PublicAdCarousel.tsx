"use client";

import { useEffect, useState } from "react";
import type { AdBottomTextItem, AdItem } from "@/lib/types";

interface PublicAdCarouselProps {
  ads: AdItem[];
  bottomTexts?: AdBottomTextItem[];
  fallbackText?: string;
}

/**
 * Rotates active image and video advertisements for public kiosk and TV displays.
 */
export function PublicAdCarousel({
  ads,
  bottomTexts = [],
  fallbackText,
}: PublicAdCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex = ads.length > 0 ? activeIndex % ads.length : 0;
  const currentAd = ads[safeIndex] ?? null;

  useEffect(() => {
    if (ads.length <= 1 || !currentAd) return;
    const durationMs = Math.max(3, currentAd.durationSec || 10) * 1000;
    const timer = setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % ads.length);
    }, durationMs);
    return () => clearTimeout(timer);
  }, [ads.length, currentAd, safeIndex]);

  const combinedBottomText = bottomTexts.map((item) => item.text.trim()).filter(Boolean).join("   •   ");

  const bottomBanner = combinedBottomText ? (
    <div className="w-full bg-black border-t border-white/10 py-3.5 overflow-hidden shrink-0">
      <div className="animate-ad-marquee whitespace-nowrap">
        <span className="text-[16px] md:text-[18px] font-medium text-white tracking-wide px-8">
          {combinedBottomText}
        </span>
        <span
          aria-hidden="true"
          className="text-[16px] md:text-[18px] font-medium text-white tracking-wide px-8"
        >
          {combinedBottomText}
        </span>
      </div>
    </div>
  ) : null;

  if (!currentAd) {
    return (
      <div className="w-full h-full bg-black flex flex-col justify-between text-center">
        <div className="flex-1 flex flex-col items-center justify-center p-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.webp"
            alt="Metro Starcare"
            className="w-full max-w-[320px] max-h-[240px] object-contain"
          />
          <p className="mt-4 text-[13px] font-medium text-[#A1A1AA] tracking-wide uppercase">
            {fallbackText?.trim() || "Clinic Promotion & Health Awareness Display"}
          </p>
        </div>
        {bottomBanner}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-black overflow-hidden flex flex-col">
      <div className="relative flex-1 min-h-0 flex items-center justify-center">
        {currentAd.mediaType === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={currentAd.id}
            src={currentAd.cloudinaryUrl}
            alt={currentAd.title}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <video
            key={currentAd.id}
            src={currentAd.cloudinaryUrl}
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-cover object-center"
          />
        )}
      </div>
      {bottomBanner}
    </div>
  );
}
