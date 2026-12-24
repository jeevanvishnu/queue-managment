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
      <div className="w-full max-w-[640px] bg-white rounded-xl overflow-hidden shadow-2xl flex flex-col items-center justify-center p-8 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.webp"
          alt="Metro Starcare"
          className="w-full max-h-[340px] object-contain"
        />
        <p className="mt-4 text-[13px] font-medium text-[#52525B] tracking-wide uppercase">
          {fallbackText?.trim() || "Clinic Promotion & Health Awareness Display"}
        </p>
      </div>
    );
  }

  const caption = currentAd.adText?.trim() || fallbackText?.trim() || currentAd.title;

  return (
    <div className="relative w-full max-w-[640px] bg-white rounded-xl overflow-hidden shadow-2xl flex flex-col">
      <div className="w-full aspect-[4/3] bg-[#141418] flex items-center justify-center overflow-hidden">
        {currentAd.mediaType === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={currentAd.id}
            src={currentAd.cloudinaryUrl}
            alt={currentAd.title}
            className="w-full h-full object-contain"
          />
        ) : (
          <video
            key={currentAd.id}
            src={currentAd.cloudinaryUrl}
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-contain"
          />
        )}
      </div>

      {caption && (
        <div className="px-5 py-3.5 bg-white border-t border-[#E4E4E7] flex items-center justify-between gap-3">
          <p className="text-[13px] font-medium text-[#141418] truncate">
            {caption}
          </p>
          {ads.length > 1 && (
            <div className="flex items-center gap-1.5 shrink-0">
              {ads.map((ad, idx) => (
                <button
                  key={ad.id}
                  type="button"
                  aria-label={`Show advertisement ${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === safeIndex
                      ? "w-5 bg-[#DB2C66]"
                      : "w-2 bg-[#D4D4D8] hover:bg-[#71717A]"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
