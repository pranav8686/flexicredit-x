"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

interface AnimatedCounterProps {
  valuePaise: number;
  hidden?: boolean;
  formatter: (paise: number) => string;
  className?: string;
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

function useReducedMotionFlag(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const check = () => {
      const lowPerf = document.documentElement.dataset.fcLowPerf === "true";
      const pref = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
      setReduced(lowPerf || pref);
    };
    check();
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    mq?.addEventListener?.("change", check);
    return () => mq?.removeEventListener?.("change", check);
  }, []);

  return reduced;
}

function OdometerDigit({ digit, reduced }: { digit: number; reduced: boolean }) {
  if (reduced) {
    return <span className="inline-block tabular-nums">{digit}</span>;
  }
  return (
    <span
      className="relative inline-block h-[1.18em] overflow-hidden align-bottom tabular-nums"
      aria-hidden="true"
    >
      <span
        className="flex flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ transform: `translateY(-${digit * 10}%)` }}
      >
        {DIGITS.map((d) => (
          <span key={d} className="h-[1.18em] leading-[1.18em] flex items-center justify-center">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Tactile slot/odometer rolling numeric string display for scores, percentages, and currency.
 */
export function OdometerText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const reduced = useReducedMotionFlag();
  const chars = useMemo(() => text.split(""), [text]);

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`} aria-label={text}>
      {chars.map((ch, idx) => {
        const code = ch.charCodeAt(0) - 48;
        if (code >= 0 && code <= 9) {
          return <OdometerDigit key={`${idx}-${chars.length}`} digit={code} reduced={reduced} />;
        }
        return (
          <span key={`s-${idx}-${ch}`} aria-hidden="true" className="inline-block">
            {ch === " " ? "\u00A0" : ch}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Smooth tactile numeric counter combining continuous ease with per-digit odometer rolling.
 */
export function AnimatedCounter({ valuePaise, hidden = false, formatter, className = "" }: AnimatedCounterProps) {
  const reduced = useReducedMotionFlag();
  const [displayValue, setDisplayValue] = useState(valuePaise);

  useEffect(() => {
    if (hidden) return;
    if (reduced || typeof window === "undefined") {
      setDisplayValue(valuePaise);
      return;
    }

    const start = displayValue;
    const delta = valuePaise - start;
    if (Math.abs(delta) < 10) {
      setDisplayValue(valuePaise);
      return;
    }

    const duration = 260;
    const t0 = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayValue(Math.round(start + delta * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valuePaise, hidden, reduced]);

  if (hidden) {
    return <span className={`tabular-nums ${className}`}>₹ •••••</span>;
  }

  return <OdometerText text={formatter(displayValue)} className={className} />;
}

interface TiltGlassCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  maxTiltDeg?: number;
}

/**
 * Interactive pointer-driven 3D tilt wrapper with soft frosted-glass specular glare sheen.
 */
export function TiltGlassCard({
  children,
  className = "",
  style,
  maxTiltDeg = 6,
}: TiltGlassCardProps) {
  const reduced = useReducedMotionFlag();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 2 * maxTiltDeg;
    const rx = -(py - 0.5) * 2 * maxTiltDeg;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, hovering: true });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });
  }

  return (
    <div style={{ perspective: 1100 }} className="w-full">
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`relative overflow-hidden backdrop-blur-md transition-transform duration-300 ease-out will-change-transform ${className}`}
        style={{
          ...style,
          transform: reduced
            ? undefined
            : `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(${tilt.hovering ? 1.008 : 1})`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Subtle frosted glass glare sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: reduced ? 0 : tilt.hovering ? 0.24 : 0.08,
            background: `radial-gradient(480px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.45), rgba(255,255,255,0.06) 45%, transparent 72%)`,
          }}
        />
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
}
