"use client";

export type PillTone = "positive" | "info" | "warn" | "critical" | "neutral";

interface StatusPillProps {
  label: string;
  tone?: PillTone;
}

const TONE_STYLES: Record<PillTone, { bg: string; text: string; dot: string }> = {
  positive: { bg: "#F0FDFA", text: "#0F766E", dot: "#0D9488" },
  info: { bg: "#F0F9FF", text: "#0369A1", dot: "#0284C7" },
  warn: { bg: "#FFFBEB", text: "#B45309", dot: "#D97706" },
  critical: { bg: "#FDF2F6", text: "#BE1F54", dot: "#DB2C66" },
  neutral: { bg: "#F1F1F4", text: "#52525B", dot: "#71717A" },
};

export function StatusPill({ label, tone = "neutral" }: StatusPillProps) {
  const palette = TONE_STYLES[tone];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium leading-none tabular-nums whitespace-nowrap"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: palette.dot }}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
