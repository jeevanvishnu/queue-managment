"use client";

interface HeartbeatLoaderProps {
  color?: string;
  size?: number;
  className?: string;
}

/**
 * Animated ECG heartbeat waveform loader.
 */
export function HeartbeatLoader({
  color = "#ec4899",
  size = 64,
  className = "",
}: HeartbeatLoaderProps) {
  const height = Math.round((size * 34) / 60);

  return (
    <div
      role="status"
      aria-label="Loading"
      className={`inline-flex items-center justify-center ${className}`}
    >
      <svg
        width={size}
        height={height}
        viewBox="0 0 60 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M 3 18 L 16 18 L 22 9 L 29 27 L 36 6 L 42 18 L 57 18"
          pathLength={100}
          stroke={color}
          strokeOpacity={0.2}
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 3 18 L 16 18 L 22 9 L 29 27 L 36 6 L 42 18 L 57 18"
          pathLength={100}
          stroke={color}
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="28 100"
          className="animate-heartbeat-pulse"
        />
      </svg>
    </div>
  );
}
