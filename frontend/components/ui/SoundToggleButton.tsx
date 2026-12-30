"use client";

import React from "react";

interface SoundToggleButtonProps {
  soundEnabled: boolean;
  onToggle: () => void;
}

/**
 * Mute/unmute toggle button for queue notification audio alerts.
 */
export function SoundToggleButton({
  soundEnabled,
  onToggle,
}: SoundToggleButtonProps) {
  return (
    <button
      type="button"
      aria-label={soundEnabled ? "Mute notification tone" : "Unmute notification tone"}
      title={
        soundEnabled
          ? "Tone: On (click to mute)"
          : "Tone: Muted (click to unmute)"
      }
      onClick={onToggle}
      className={`w-9 h-9 inline-flex items-center justify-center rounded-lg tactile-press ${
        soundEnabled
          ? "bg-[#F0FDFA] text-[#0F766E]"
          : "bg-[#F1F1F4] text-[#71717A]"
      }`}
    >
      {soundEnabled ? (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      ) : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5" />
          <path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          <path d="m2 2 20 20" />
        </svg>
      )}
    </button>
  );
}
