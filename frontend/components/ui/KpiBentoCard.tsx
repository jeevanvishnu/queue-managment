"use client";

import Link from "next/link";
import { Sparkline } from "./Sparkline";

interface KpiBentoCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  deltaLabel: string;
  deltaTone?: "positive" | "critical";
  sparklinePoints: number[];
  sparklineColor?: "#DB2C66" | "#0D9488";
  href?: string;
}

export function KpiBentoCard({
  title,
  value,
  subtitle,
  deltaLabel,
  deltaTone = "positive",
  sparklinePoints,
  sparklineColor = "#0D9488",
  href,
}: KpiBentoCardProps) {
  const deltaColor = deltaTone === "critical" ? "#DB2C66" : "#0F766E";

  return (
    <div className="bg-white rounded-2xl min-h-[148px] px-6 py-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[15px] font-medium leading-[1.4] tracking-[-0.01em] text-[#141418]">
          {title}
        </h2>
        {href ? (
          <Link
            href={href}
            aria-label={`Open ${title}`}
            className="w-9 h-9 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] flex items-center justify-center text-[#141418] text-sm tactile-press shrink-0"
          >
            ↗
          </Link>
        ) : (
          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-lg bg-[#F1F1F4] flex items-center justify-center text-[#141418] text-sm shrink-0"
          >
            ↗
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-3 mt-4">
        <div className="min-w-0">
          <div
            className="text-[12px] font-medium leading-none tabular-nums mb-1.5"
            style={{ color: deltaColor }}
          >
            {deltaLabel}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[36px] font-normal leading-[1.1] tracking-[-0.03em] text-[#141418] tabular-nums">
              {value}
            </span>
            {subtitle && (
              <span className="text-[12px] font-medium text-[#71717A] tabular-nums truncate">
                {subtitle}
              </span>
            )}
          </div>
        </div>
        <Sparkline points={sparklinePoints} color={sparklineColor} />
      </div>
    </div>
  );
}
