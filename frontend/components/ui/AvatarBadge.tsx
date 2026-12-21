"use client";

interface AvatarBadgeProps {
  name: string;
  tone?: "primary" | "teal" | "neutral";
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, "").trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

const AVATAR_TONES = {
  primary: { bg: "#FDF2F6", text: "#BE1F54" },
  teal: { bg: "#F0FDFA", text: "#0F766E" },
  neutral: { bg: "#F1F1F4", text: "#141418" },
};

export function AvatarBadge({ name, tone = "neutral" }: AvatarBadgeProps) {
  const palette = AVATAR_TONES[tone];
  return (
    <div
      className="w-10 h-10 rounded-lg flex items-center justify-center text-[13px] font-medium shrink-0 select-none"
      style={{ backgroundColor: palette.bg, color: palette.text }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
