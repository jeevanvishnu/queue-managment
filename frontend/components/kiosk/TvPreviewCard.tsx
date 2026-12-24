"use client";

import { useEffect, useRef, useState } from "react";
import { TvConfig } from "@/lib/types";

interface TvPreviewCardProps {
  config: TvConfig;
}

type TvScreenMode = "reception" | "doctor";

const TV_VIRTUAL_WIDTH = 1280;
const TV_VIRTUAL_HEIGHT = 720;

export function TvPreviewCard({ config }: TvPreviewCardProps) {
  void config;
  const [activeScreen, setActiveScreen] = useState<TvScreenMode>("reception");
  const [reloadKey, setReloadKey] = useState(0);
  const [scale, setScale] = useState(0.36);
  const viewportRef = useRef<HTMLDivElement>(null);

  const previewPath =
    activeScreen === "reception" ? "/reception-token" : "/doctor-token";

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / TV_VIRTUAL_WIDTH);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="bg-white rounded-2xl p-6 flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-medium text-[#141418]">
              TV Display Preview
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
              Live 16:9
            </span>
          </div>
          <p className="text-[12px] text-[#71717A] mt-0.5">
            Waiting-room screen •{" "}
            <span className="font-mono text-[#52525B]">{previewPath}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="px-2.5 py-1 rounded-md bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#3F3F46] text-[12px] font-medium transition-colors"
            title="Reload live TV screen"
          >
            Reload
          </button>
          <a
            href={previewPath}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-md bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#3F3F46] text-[12px] font-medium transition-colors"
            title="Open live TV page in new tab"
          >
            Open ↗
          </a>
        </div>
      </div>

      {/* Reception / Doctor Segmented Toggle */}
      <div className="grid grid-cols-2 p-1 bg-[#F4F4F5] rounded-xl mb-5 gap-1">
        {(
          [
            { id: "reception", label: "Reception TV" },
            { id: "doctor", label: "Doctor TV" },
          ] as const
        ).map((mode) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => setActiveScreen(mode.id)}
            className={`px-3 py-2 rounded-lg text-[13px] font-medium transition-all ${
              activeScreen === mode.id
                ? "bg-[#141418] text-white shadow-sm"
                : "text-[#52525B] hover:text-[#141418]"
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {/* Widescreen TV Hardware Frame */}
      <div className="flex flex-col items-center">
        <div className="w-full rounded-[22px] bg-[#18181B] p-3 shadow-[0_20px_45px_-15px_rgba(20,20,24,0.4)] border border-[#27272A]">
          {/* Top Bezel Sensor Bar */}
          <div className="flex items-center justify-center gap-2 pb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3F3F46]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27272A] ring-1 ring-[#3F3F46] flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-[#52525B]" />
            </span>
            <span
              className="w-1.5 h-1.5 rounded-full bg-[#10B981]"
              title="TV Display Online"
            />
          </div>

          {/* Scaled 16:9 Live TV Viewport (no scrollbars, full desktop TV layout) */}
          <div
            ref={viewportRef}
            className="w-full aspect-video rounded-[12px] overflow-hidden bg-white border border-[#27272A] relative"
          >
            <div
              className="origin-top-left"
              style={{
                width: TV_VIRTUAL_WIDTH,
                height: TV_VIRTUAL_HEIGHT,
                transform: `scale(${scale})`,
              }}
            >
              <iframe
                key={`${activeScreen}-${reloadKey}`}
                src={previewPath}
                title={`Live ${activeScreen === "reception" ? "Reception" : "Doctor"} Token TV Screen`}
                scrolling="no"
                className="w-[1280px] h-[720px] border-0 bg-white overflow-hidden"
              />
            </div>
          </div>

          {/* Bottom Bezel Bar */}
          <div className="flex items-center justify-center gap-2 pt-2">
            <span className="w-12 h-1 rounded-full bg-[#3F3F46]" />
          </div>
        </div>

        {/* TV Stand Neck & Base */}
        <div className="w-24 h-4 bg-gradient-to-b from-[#27272A] to-[#18181B] border-x border-[#3F3F46]" />
        <div className="w-44 h-2.5 rounded-full bg-[#18181B] shadow-md" />
      </div>
    </div>
  );
}
