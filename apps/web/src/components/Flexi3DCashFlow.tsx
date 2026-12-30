"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import { Box, CheckCircle2, Coins, Layers, RotateCcw, ShieldCheck, Sparkles, Waves, Zap } from "lucide-react";
import { calcHypotheticalAffordability } from "@flexicredit/financial-engine";
import { formatINR, getTodayIST, rupeesToPaise } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AnimatedCounter, OdometerText } from "./SignatureMotion";

interface BucketSpec {
  id: "collateral" | "limitBoost" | "emergency" | "goalFund";
  label: string;
  shortLabel: string;
  colorHex: string;
  channelY: number;
}

const DEFAULT_PCTS: Record<BucketSpec["id"], number> = {
  collateral: 45,
  limitBoost: 25,
  emergency: 20,
  goalFund: 10,
};

/**
 * Interactive Money Flow & Allocation Builder.
 * Default Visual B ("Minimalist Luminous Liquid Channels") harmonizes seamlessly with the user's
 * selected Light or Dark palette, with an optional live toggle into 3D WebGL isometric inspection.
 */
export function Flexi3DCashFlow() {
  const {
    state,
    extras,
    assessment,
    addIncome,
    contributeSavingsGoal,
    workspaceScope,
    resolvedPalette,
  } = useFlexiStore();

  const [depositRupees, setDepositRupees] = useState(2500);
  const [pcts, setPcts] = useState<Record<BucketSpec["id"], number>>(DEFAULT_PCTS);
  const [visualMode, setVisualMode] = useState<"liquid" | "3d">("liquid");
  const [verifying, setVerifying] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [webglReady, setWebglReady] = useState(true);
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const simStateRef = useRef({
    pcts: DEFAULT_PCTS,
    depositRupees: 2500,
    burstUntil: 0,
    pulseUntil: 0,
    pointerX: 0,
    pointerY: 0,
  });

  const bucketMeta: BucketSpec[] = useMemo(
    () => [
      { id: "collateral", label: "Cash Collateral", shortLabel: "Collateral", colorHex: resolvedPalette.accent, channelY: 38 },
      { id: "limitBoost", label: "Limit Boost", shortLabel: "Limit Boost", colorHex: "#0284C7", channelY: 86 },
      { id: "emergency", label: "Emergency Reserve", shortLabel: "Emergency", colorHex: resolvedPalette.primary, channelY: 134 },
      { id: "goalFund", label: "Goal-to-Credit Fund", shortLabel: "Goal Fund", colorHex: "#6366F1", channelY: 182 },
    ],
    [resolvedPalette.accent, resolvedPalette.primary],
  );

  useEffect(() => {
    simStateRef.current.pcts = pcts;
    simStateRef.current.depositRupees = depositRupees;
  }, [pcts, depositRupees]);

  const triggerVerifyBurst = (isConfirm = false) => {
    const now = performance.now();
    simStateRef.current.burstUntil = now + (isConfirm ? 1700 : 950);
    if (isConfirm) {
      simStateRef.current.pulseUntil = now + 1800;
    }
    setVerifying(true);
    setPulseCount((c) => c + 1);
    window.setTimeout(() => setVerifying(false), isConfirm ? 1600 : 900);
  };

  const updateBucketPct = (targetId: BucketSpec["id"], nextVal: number) => {
    const clamped = Math.max(5, Math.min(85, Math.round(nextVal)));
    setPcts((prev) => {
      const others = (Object.keys(prev) as Array<BucketSpec["id"]>).filter((k) => k !== targetId);
      const remaining = 100 - clamped;
      const prevOthersSum = others.reduce((acc, k) => acc + prev[k], 0) || 1;
      const updated = { ...prev, [targetId]: clamped };
      let allocated = 0;
      others.forEach((k, idx) => {
        if (idx === others.length - 1) {
          updated[k] = Math.max(0, remaining - allocated);
        } else {
          const share = Math.round((prev[k] / prevOthersSum) * remaining);
          updated[k] = share;
          allocated += share;
        }
      });
      return updated;
    });
  };

  const addQuickDeposit = (deltaRupees: number) => {
    setDepositRupees((v) => Math.min(25000, v + deltaRupees));
    triggerVerifyBurst(false);
  };

  // Shared deterministic impact calculation using @flexicredit/financial-engine
  const impact = useMemo(() => {
    const depositPaise = rupeesToPaise(depositRupees);
    const boostSharePaise = Math.round((depositPaise * pcts.limitBoost) / 100);
    const collateralSharePaise = Math.round((depositPaise * pcts.collateral) / 100);
    const reserveSharePaise = Math.round((depositPaise * pcts.emergency) / 100);
    const goalSharePaise = Math.max(0, depositPaise - boostSharePaise - collateralSharePaise - reserveSharePaise);

    const baselinePrincipalPaise = assessment.hypotheticalAffordablePrincipalPaise;
    const baseIncomePaise = Math.max(assessment.conservativeMonthlyIncomePaise, rupeesToPaise(8000));
    const projectedIncomePaise = baseIncomePaise + boostSharePaise + Math.round(collateralSharePaise * 0.4);

    const projected = calcHypotheticalAffordability({
      conservativeMonthlyIncomePaise: projectedIncomePaise,
      essentialMonthlyExpensesPaise: assessment.monthlyEssentialExpensesPaise,
      existingObligationsPaise: assessment.monthlyExistingObligationsPaise,
      safetyFactorPct: Math.min(80, Math.round(62 + (pcts.emergency + pcts.collateral) * 0.2)),
      annualInterestBps: 1400,
      durationMonths: assessment.suggestedDurationMonths || 12,
    });

    const projectedPrincipalPaise = Math.max(baselinePrincipalPaise, projected.affordablePrincipalPaise);
    const deltaPrincipalPaise = Math.max(0, projectedPrincipalPaise - baselinePrincipalPaise);
    const scoreBoost = Math.min(18, Math.round((depositRupees / 2500) * 2 + (pcts.emergency + pcts.collateral) / 14));
    const projectedResilience = Math.min(99, assessment.resilienceIndex + scoreBoost);

    return {
      depositPaise,
      collateralSharePaise,
      boostSharePaise,
      reserveSharePaise,
      goalSharePaise,
      baselinePrincipalPaise,
      projectedPrincipalPaise,
      deltaPrincipalPaise,
      projectedResilience,
      projectedSafeInstallmentPaise: Math.max(assessment.timelineVerifiedInstallmentPaise, projected.maxSafeInstallmentPaise),
    };
  }, [depositRupees, pcts, assessment]);

  async function handleConfirmAllocation() {
    if (depositRupees <= 0) return;
    setSaving(true);
    setConfirmMessage(null);
    triggerVerifyBurst(true);
    try {
      const amountPaise = rupeesToPaise(depositRupees);
      await addIncome({
        date: getTodayIST(),
        amountPaise,
        sourceType: "other_synthetic",
        sourceName: "Cash Flow Allocation Deposit",
        description: `Allocated: ${pcts.collateral}% Collateral, ${pcts.limitBoost}% Boost, ${pcts.emergency}% Reserve, ${pcts.goalFund}% Goal`,
        isRecurring: false,
        isReimbursementOrTransfer: false,
        workspaceScope: workspaceScope === "business" ? "business" : "personal",
      });
      const activeGoal = state.savingsGoals[0];
      const reserveContribution = impact.reserveSharePaise + impact.goalSharePaise;
      if (activeGoal && reserveContribution > 0) {
        await contributeSavingsGoal(
          activeGoal.id,
          reserveContribution,
          "Routed via Money Flow Builder",
        );
      }
      setConfirmMessage(
        `Routed ${formatINR(amountPaise)} across 4 simulated buckets & synced ledger.`,
      );
    } finally {
      setSaving(false);
    }
  }

  // Optional 3D WebGL Renderer (only mounted when visualMode === "3d")
  useEffect(() => {
    if (visualMode !== "3d") return;
    const container = canvasHostRef.current;
    if (!container || typeof window === "undefined") return;
    const lowPerf = document.documentElement.dataset.fcLowPerf === "true";
    if (lowPerf) {
      setWebglReady(false);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setWebglReady(false);
      return;
    }

    const w = container.clientWidth || 720;
    const h = container.clientHeight || 360;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    const baseCam = new THREE.Vector3(6.8, 5.1, 8.0);
    camera.position.copy(baseCam);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(6, 10, 6);
    scene.add(keyLight);

    const primaryNum = Number.parseInt(resolvedPalette.primary.replace("#", ""), 16) || 0x0d3b2e;
    const accentNum = Number.parseInt(resolvedPalette.accent.replace("#", ""), 16) || 0x059669;

    const machine = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.4, 1.8),
      new THREE.MeshStandardMaterial({ color: primaryNum, metalness: 0.45, roughness: 0.3 }),
    );
    scene.add(machine);

    const scanRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.04, 12, 64),
      new THREE.MeshBasicMaterial({ color: accentNum, transparent: true, opacity: 0.82 }),
    );
    scanRing.rotation.x = Math.PI / 2;
    scanRing.position.y = 0.15;
    scene.add(scanRing);

    const pipeDefs: Array<{ id: BucketSpec["id"]; end: [number, number, number]; color: number }> = [
      { id: "collateral", end: [-3.0, 0.35, -3.1], color: accentNum },
      { id: "limitBoost", end: [-1.0, 0.9, -3.4], color: 0x0284c7 },
      { id: "emergency", end: [1.0, 0.9, -3.4], color: primaryNum },
      { id: "goalFund", end: [3.0, 0.35, -3.1], color: 0x6366f1 },
    ];

    const pipeSystems = pipeDefs.map((cfg, idx) => {
      const start = new THREE.Vector3((idx - 1.5) * 0.44, 0.15, -0.95);
      const mid1 = new THREE.Vector3((idx - 1.5) * 1.15, 0.45, -1.9);
      const mid2 = new THREE.Vector3(cfg.end[0] * 0.85, cfg.end[1] + 0.15, -2.75);
      const end = new THREE.Vector3(...cfg.end);
      const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);

      scene.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, 32, 0.1, 12, false),
          new THREE.MeshPhysicalMaterial({ color: cfg.color, transparent: true, opacity: 0.42, roughness: 0.15 }),
        ),
      );

      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.88, 0.88),
        new THREE.MeshPhysicalMaterial({ color: cfg.color, transparent: true, opacity: 0.55, roughness: 0.15 }),
      );
      cube.position.copy(end);
      scene.add(cube);

      const particles = Array.from({ length: 18 }, (_, k) => {
        const pm = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: cfg.color }));
        scene.add(pm);
        return { mesh: pm, offset: k / 18 };
      });
      return { id: cfg.id, curve, cube, particles, baseY: cfg.end[1] };
    });

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const st = simStateRef.current;
      const now = performance.now();
      const isBurst = now < st.burstUntil;
      camera.position.x += (baseCam.x + st.pointerX * 1.1 - camera.position.x) * 0.06;
      camera.position.y += (baseCam.y + st.pointerY * 0.6 - camera.position.y) * 0.06;
      camera.lookAt(0, 0.35, -0.6);
      scanRing.rotation.z = elapsed * (isBurst ? 2.6 : 0.8);

      pipeSystems.forEach((sys, sIdx) => {
        const pct = st.pcts[sys.id];
        const shareNorm = Math.max(0.06, pct / 100);
        const activeCount = Math.max(2, Math.round((pct / 100) * sys.particles.length));
        sys.cube.rotation.y = elapsed * (0.45 + shareNorm * 0.5) + sIdx;
        sys.cube.position.y = sys.baseY + Math.sin(elapsed * 2 + sIdx) * 0.08;
        const speed = (0.3 + shareNorm * 0.4) * (isBurst ? 1.5 : 1.0);
        sys.particles.forEach((pt, pIdx) => {
          pt.mesh.visible = pIdx < activeCount;
          pt.mesh.position.copy(sys.curve.getPointAt((pt.offset + elapsed * speed) % 1));
        });
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [visualMode, resolvedPalette.primary, resolvedPalette.accent]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    simStateRef.current.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    simStateRef.current.pointerY = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  return (
    <section
      className="fc-card overflow-hidden transition-colors"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        simStateRef.current.pointerX = 0;
        simStateRef.current.pointerY = 0;
      }}
    >
      {/* Top HUD + Stage + Right Impact Glass Card */}
      <div className="grid lg:grid-cols-12 gap-4 p-4 sm:p-5">
        <div
          className="lg:col-span-8 flex flex-col justify-between rounded-2xl border p-4 sm:p-5 relative overflow-hidden"
          style={{
            backgroundColor: resolvedPalette.surfaceMuted,
            borderColor: resolvedPalette.border,
          }}
        >
          {/* Top-Left Live Badge + Visual Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: resolvedPalette.surface,
                borderColor: resolvedPalette.border,
                color: resolvedPalette.primary,
              }}
            >
              <span
                className={`h-2 w-2 rounded-full ${verifying ? "animate-ping" : "animate-pulse"}`}
                style={{ backgroundColor: resolvedPalette.accent }}
              />
              <span>FlexiCredit-X &bull; Live Money Flow</span>
            </span>

            <div
              className="inline-flex rounded-xl border p-0.5 text-xs"
              style={{ backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }}
            >
              <button
                type="button"
                onClick={() => setVisualMode("liquid")}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition-colors"
                style={
                  visualMode === "liquid"
                    ? { backgroundColor: resolvedPalette.primary, color: resolvedPalette.onPrimary }
                    : { color: resolvedPalette.mutedText }
                }
              >
                <Waves className="h-3.5 w-3.5" />
                <span>Liquid Channels</span>
              </button>
              <button
                type="button"
                onClick={() => setVisualMode("3d")}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition-colors"
                style={
                  visualMode === "3d"
                    ? { backgroundColor: resolvedPalette.primary, color: resolvedPalette.onPrimary }
                    : { color: resolvedPalette.mutedText }
                }
              >
                <Box className="h-3.5 w-3.5" />
                <span>3D Stage</span>
              </button>
            </div>
          </div>

          {/* Primary Visual B: Theme-Matched Minimalist Luminous Liquid Channels */}
          {visualMode === "liquid" || !webglReady ? (
            <div key="liquid" className="my-auto py-1">
              <svg
                viewBox="0 0 660 220"
                className="w-full h-auto rounded-xl border"
                style={{ backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }}
                role="img"
                aria-label="Luminous liquid flow channels splitting synthetic deposit proportionally into four buckets"
              >
                {/* Cash Intake Pool Node */}
                <rect
                  x="16"
                  y="54"
                  width="148"
                  height="112"
                  rx="16"
                  fill={resolvedPalette.surfaceMuted}
                  stroke={verifying ? resolvedPalette.accent : resolvedPalette.primary}
                  strokeWidth={verifying ? "2.6" : "1.8"}
                />
                <text x="32" y="84" fill={resolvedPalette.accent} fontSize="11" fontWeight="700">
                  CASH INTAKE POOL
                </text>
                <text x="32" y="114" fill={resolvedPalette.ink} fontSize="22" fontWeight="800">
                  {extras.hideBalances ? "₹ •••••" : formatINR(impact.depositPaise)}
                </text>
                <text x="32" y="138" fill={resolvedPalette.mutedText} fontSize="11">
                  {verifying ? "Verifying & Routing..." : "100% Real-Time Split"}
                </text>
                {verifying && (
                  <circle cx="144" cy="76" r="6" fill={resolvedPalette.accent}>
                    <animate attributeName="r" values="4;9;4" dur="0.7s" repeatCount="indefinite" />
                  </circle>
                )}

                {/* Proportional Luminous Liquid Channels -> 4 Engine Cards */}
                {bucketMeta.map((b, idx) => {
                  const pct = pcts[b.id];
                  const paise =
                    b.id === "collateral"
                      ? impact.collateralSharePaise
                      : b.id === "limitBoost"
                        ? impact.boostSharePaise
                        : b.id === "emergency"
                          ? impact.reserveSharePaise
                          : impact.goalSharePaise;
                  const pathD = `M 164 110 C 242 110, 242 ${b.channelY}, 330 ${b.channelY}`;
                  const trackW = Math.max(5, Math.round(4 + (pct / 100) * 14));
                  const streamW = Math.max(2.5, Math.round(2 + (pct / 100) * 6));
                  const dur = Math.max(0.75, 2.2 - (pct / 100) * 1.25);

                  return (
                    <g key={b.id}>
                      {/* Frosted Glass Channel Outer Track */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={b.colorHex}
                        strokeOpacity="0.22"
                        strokeWidth={trackW}
                        strokeLinecap="round"
                      />
                      {/* Animated Flowing Luminous Stream */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={b.colorHex}
                        strokeWidth={streamW}
                        strokeLinecap="round"
                        strokeDasharray="10 10"
                      >
                        <animate
                          attributeName="stroke-dashoffset"
                          from="40"
                          to="0"
                          dur={`${dur.toFixed(2)}s`}
                          repeatCount="indefinite"
                        />
                      </path>
                      {/* Traveling Glowing Orb */}
                      <circle r={pct >= 30 ? 5 : 3.8} fill={b.colorHex}>
                        <animateMotion dur={`${dur.toFixed(2)}s`} begin={`${idx * 0.25}s`} repeatCount="indefinite" path={pathD} />
                      </circle>

                      {/* Target Frosted Engine Card */}
                      <rect
                        x="330"
                        y={b.channelY - 19}
                        width="314"
                        height="38"
                        rx="11"
                        fill={resolvedPalette.surfaceMuted}
                        stroke={b.colorHex}
                        strokeOpacity="0.55"
                        strokeWidth="1.4"
                      />
                      <circle cx="348" cy={b.channelY} r="5.5" fill={b.colorHex} />
                      <text x="364" y={b.channelY + 4} fill={resolvedPalette.ink} fontSize="12.5" fontWeight="700">
                        {b.label}
                      </text>
                      <text
                        x="630"
                        y={b.channelY + 4}
                        textAnchor="end"
                        fill={b.colorHex}
                        fontSize="12.5"
                        fontWeight="800"
                      >
                        {pct}% · {extras.hideBalances ? "₹•••" : formatINR(paise)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div key="stage3d" ref={canvasHostRef} className="h-[260px] sm:h-[310px] w-full rounded-xl overflow-hidden" />
          )}

          {/* Clean Full-Name Summary Row (Zero Truncation) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 text-xs">
            {bucketMeta.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2"
                style={{ backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }}
              >
                <span className="font-semibold truncate" style={{ color: resolvedPalette.ink }}>
                  {b.shortLabel}
                </span>
                <span className="font-bold tabular-nums shrink-0" style={{ color: b.colorHex }}>
                  {pcts[b.id]}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel: Frosted Capacity & Safety Impact Card */}
        <div
          className="lg:col-span-4 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4"
          style={{
            backgroundColor: resolvedPalette.surfaceMuted,
            borderColor: resolvedPalette.border,
          }}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold flex items-center gap-1.5" style={{ color: resolvedPalette.primary }}>
                <Zap className="h-3.5 w-3.5" style={{ color: resolvedPalette.accent }} />
                <span>Simulated Capacity Impact</span>
              </span>
              <span
                className="text-[11px] rounded-full px-2.5 py-0.5 font-semibold border"
                style={{
                  backgroundColor: resolvedPalette.surface,
                  borderColor: resolvedPalette.border,
                  color: resolvedPalette.mutedText,
                }}
              >
                Synthetic Estimate
              </span>
            </div>

            <div
              className="rounded-xl border p-3.5 space-y-1"
              style={{ backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }}
            >
              <div className="text-[11px]" style={{ color: resolvedPalette.mutedText }}>
                Indicative Hypothetical Principal
              </div>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-xs line-through tabular-nums" style={{ color: resolvedPalette.mutedText }}>
                  {extras.hideBalances ? "₹ •••••" : formatINR(impact.baselinePrincipalPaise)}
                </span>
                <span className="text-xs font-bold" style={{ color: resolvedPalette.accent }}>&rarr;</span>
                <AnimatedCounter
                  valuePaise={impact.projectedPrincipalPaise}
                  hidden={extras.hideBalances}
                  formatter={formatINR}
                  className="font-heading text-2xl font-bold"
                />
              </div>
              <div className="text-[11px] font-semibold" style={{ color: resolvedPalette.accent }}>
                {impact.deltaPrincipalPaise > 0
                  ? `+${extras.hideBalances ? "₹ •••••" : formatINR(impact.deltaPrincipalPaise)} simulated headroom`
                  : "Adjust deposit or split mix to test capacity"}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div
                className="rounded-xl border p-3"
                style={{ backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }}
              >
                <div className="text-[11px]" style={{ color: resolvedPalette.mutedText }}>Safe Installment</div>
                <AnimatedCounter
                  valuePaise={impact.projectedSafeInstallmentPaise}
                  hidden={extras.hideBalances}
                  formatter={formatINR}
                  className="text-base font-bold mt-0.5"
                />
                <div className="text-[10px]" style={{ color: resolvedPalette.accent }}>/ month simulated</div>
              </div>
              <div
                className="rounded-xl border p-3"
                style={{ backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }}
              >
                <div className="text-[11px]" style={{ color: resolvedPalette.mutedText }}>Safety Score</div>
                <div className="text-base font-bold mt-0.5" style={{ color: resolvedPalette.primary }}>
                  <OdometerText text={`${impact.projectedResilience}/100`} />
                </div>
                <div className="text-[10px]" style={{ color: resolvedPalette.mutedText }}>
                  vs {assessment.resilienceIndex} baseline
                </div>
              </div>
            </div>

            {/* Proportional Animated Progress Bars */}
            <div className="space-y-2 pt-1">
              <div className="flex justify-between text-[11px]" style={{ color: resolvedPalette.mutedText }}>
                <span>Live Bucket Split ({formatINR(impact.depositPaise)})</span>
                <span className="font-semibold" style={{ color: resolvedPalette.accent }}>100% Routed</span>
              </div>
              {bucketMeta.map((b) => {
                const paise =
                  b.id === "collateral"
                    ? impact.collateralSharePaise
                    : b.id === "limitBoost"
                      ? impact.boostSharePaise
                      : b.id === "emergency"
                        ? impact.reserveSharePaise
                        : impact.goalSharePaise;
                return (
                  <div key={b.id} className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span style={{ color: resolvedPalette.ink }}>{b.label}</span>
                      <span className="tabular-nums font-semibold" style={{ color: resolvedPalette.ink }}>
                        {extras.hideBalances ? "₹ •••••" : formatINR(paise)} ({pcts[b.id]}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: resolvedPalette.border }}>
                      <motion.div
                        animate={{ width: `${pcts[b.id]}%` }}
                        transition={{ type: "spring", stiffness: 200, damping: 24 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: b.colorHex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            className="text-[11px] border-t pt-2.5 flex items-center gap-1.5"
            style={{ borderColor: resolvedPalette.border, color: resolvedPalette.mutedText }}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" style={{ color: resolvedPalette.accent }} />
            <span>Simulated planning model only — never a lending decision or bank deposit.</span>
          </div>
        </div>
      </div>

      {/* Bottom Action Deck */}
      <div
        className="border-t p-4 sm:p-5 space-y-4"
        style={{ backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold flex items-center gap-1.5 mr-1" style={{ color: resolvedPalette.primary }}>
              <Coins className="h-4 w-4" style={{ color: resolvedPalette.accent }} />
              <span>Intake Amount:</span>
            </span>
            {[500, 1000, 5000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => addQuickDeposit(amt)}
                className="rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors active:scale-95"
                style={{
                  backgroundColor: resolvedPalette.surfaceMuted,
                  borderColor: resolvedPalette.borderStrong,
                  color: resolvedPalette.primary,
                }}
              >
                +₹{amt.toLocaleString("en-IN")}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setDepositRupees(2500);
                setPcts(DEFAULT_PCTS);
              }}
              aria-label="Reset allocation defaults"
              className="rounded-xl border px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
              style={{ borderColor: resolvedPalette.border, color: resolvedPalette.mutedText }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex items-center gap-3 flex-1 min-w-[220px] max-w-sm">
            <input
              aria-label="Deposit amount slider"
              type="range"
              min={500}
              max={25000}
              step={500}
              value={depositRupees}
              onChange={(e) => {
                setDepositRupees(Number(e.target.value));
                triggerVerifyBurst(false);
              }}
              className="w-full"
              style={{ accentColor: resolvedPalette.accent }}
            />
            <span className="text-sm font-bold tabular-nums min-w-[82px] text-right" style={{ color: resolvedPalette.primary }}>
              {formatINR(rupeesToPaise(depositRupees))}
            </span>
          </div>
        </div>

        {/* 4 Interactive Allocation Sliders */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {bucketMeta.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border p-3 space-y-1.5"
              style={{ backgroundColor: resolvedPalette.surfaceMuted, borderColor: resolvedPalette.border }}
            >
              <div className="flex justify-between font-semibold">
                <span style={{ color: resolvedPalette.ink }}>{b.label}</span>
                <span className="tabular-nums" style={{ color: b.colorHex }}>
                  {pcts[b.id]}%
                </span>
              </div>
              <input
                aria-label={`${b.label} percentage`}
                type="range"
                min={5}
                max={85}
                step={5}
                value={pcts[b.id]}
                onChange={(e) => updateBucketPct(b.id, Number(e.target.value))}
                className="w-full"
                style={{ accentColor: b.colorHex }}
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <AnimatePresence mode="wait">
            {confirmMessage ? (
              <motion.div
                key={`msg-${pulseCount}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="inline-flex items-center gap-2 text-xs font-semibold"
                style={{ color: resolvedPalette.accent }}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{confirmMessage}</span>
              </motion.div>
            ) : (
              <div key="hint" className="text-xs flex items-center gap-1.5" style={{ color: resolvedPalette.mutedText }}>
                <Layers className="h-3.5 w-3.5" style={{ color: resolvedPalette.accent }} />
                <span>Move any slider to animate liquid channels live, or confirm to log synthetic allocation.</span>
              </div>
            )}
          </AnimatePresence>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleConfirmAllocation()}
            className="rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 inline-flex items-center gap-2 disabled:opacity-60"
            style={{
              backgroundColor: resolvedPalette.primary,
              color: resolvedPalette.onPrimary,
            }}
          >
            <Sparkles className="h-4 w-4" />
            <span>{saving ? "Routing & Syncing..." : "Confirm & Allocate Cash"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
