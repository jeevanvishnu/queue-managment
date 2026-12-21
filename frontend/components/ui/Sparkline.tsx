"use client";

import { useId } from "react";

interface SparklineProps {
  points: number[];
  color?: "#DB2C66" | "#0D9488";
}

export function Sparkline({ points, color = "#0D9488" }: SparklineProps) {
  const gradientId = useId();
  const width = 96;
  const height = 40;
  const padding = 3;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  const coords = points.map((value, index) => {
    const x = padding + (index / Math.max(points.length - 1, 1)) * (width - padding * 2);
    const y = height - padding - ((value - min) / range) * (height - padding * 2);
    return { x, y };
  });

  // 4-step minimalist stepped path
  let linePath = "";
  coords.forEach((pt, idx) => {
    if (idx === 0) {
      linePath += `M ${pt.x} ${pt.y}`;
    } else {
      const prev = coords[idx - 1];
      const midX = (prev.x + pt.x) / 2;
      linePath += ` L ${midX} ${prev.y} L ${midX} ${pt.y} L ${pt.x} ${pt.y}`;
    }
  });

  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath = `${linePath} L ${last.x} ${height} L ${first.x} ${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.08" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
