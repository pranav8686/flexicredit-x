import React from "react";

interface FlexiLogoProps {
  compact?: boolean;
  light?: boolean;
  monochrome?: boolean;
}

export function FlexiLogo({ compact = false, light = false, monochrome = false }: FlexiLogoProps) {
  const wordStyle = monochrome
    ? { color: light ? "#FFFCF8" : "var(--fc-ink)" }
    : light
      ? { color: "#FFFCF8" }
      : { color: "var(--fc-primary)" };

  const bgFill = monochrome
    ? light
      ? "rgba(255,255,255,0.16)"
      : "#262321"
    : light
      ? "rgba(255,252,248,0.14)"
      : "var(--fc-primary)";

  const strokePrimary = monochrome ? "#FFFCF8" : "var(--fc-sand)";
  const strokeMid = monochrome ? "#E3D9CF" : "var(--fc-accent)";
  const accentColor = monochrome ? "#FFFCF8" : "var(--fc-sand)";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" fill={bgFill} />
        <path
          d="M18 44V27C18 21.477 22.477 17 28 17H45"
          stroke={strokePrimary}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M26 44V34C26 30.134 29.134 27 33 27H45"
          stroke={strokeMid}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M34 44V40C34 38.343 35.343 37 37 37H45"
          stroke={accentColor}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx="46" cy="17" r="3.5" fill={accentColor} />
      </svg>
      {!compact && (
        <span
          className="font-heading text-[18px] font-bold tracking-[-0.03em] leading-none"
          style={wordStyle}
        >
          flexicredit
        </span>
      )}
    </div>
  );
}
