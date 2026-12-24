"use client";

import { useEffect, useState } from "react";
import type { AdItem } from "@/lib/types";

interface PublicAdCarouselProps {
  ads: AdItem[];
  fallbackText?: string;
}

/**
 * Rotates active image and video advertisements for public kiosk and TV displays.
 */
export function PublicAdCarousel({ ads, fallbackText }: PublicAdCarouselProps) {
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

  if (!currentAd) {
    return (
      <div className="w-full h-full bg-black flex flex-col items-center justify-center p-8 text-center">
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
    );
  }

  return (
    <div className="relative w-full h-full bg-black overflow-hidden flex items-center justify-center">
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

      {ads.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/45 backdrop-blur-sm">
          {ads.map((ad, idx) => (
            <button
              key={ad.id}
              type="button"
              aria-label={`Show advertisement ${idx + 1}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === safeIndex
                  ? "w-5 bg-[#DB2C66]"
                  : "w-2 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
