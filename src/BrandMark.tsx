import { useId } from "react";
import "./brand-mark.css";

// The dot needs room to move into the wordmark gap without moving the text.
export function BrandMark({
  size,
  violet = false,
}: {
  size: number;
  violet?: boolean;
}) {
  const gradient = useId();
  return (
    <svg
      className="continua-mark"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradient} x2=".8" y2="1">
          <stop stopColor={violet ? "#7063ff" : "#4eb0ff"} />
          <stop offset="1" stopColor={violet ? "#3835c9" : "#0976d1"} />
        </linearGradient>
      </defs>
      <g
        stroke={`url(#${gradient})`}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      >
        <path d="M32 8.45A16.5 16.5 0 1 0 32 31.55" />
        <path d="M27.2 13.8A9.45 9.45 0 1 0 27.2 26.2" />
      </g>
      <g className="mark-travel">
        <g className="mark-lift">
          <circle
            cx="32.5"
            cy="20"
            r="3.3"
            fill={violet ? "#8679ff" : "#1b8ce8"}
          />
        </g>
      </g>
    </svg>
  );
}
