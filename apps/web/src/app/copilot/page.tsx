"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, ChevronDown, ChevronUp, Mic, MicOff, Send, ShieldCheck, Sliders, Volume2, VolumeX } from "lucide-react";
import {
  buildDeterministicMultilingualExplanation,
  type FlexiAiResponse,
} from "@flexicredit/ai-contracts";
import { DEFAULT_TWIN_LEVERS, simulateDigitalTwin } from "@flexicredit/simulation-engine";
import { getDictionary, SUPPORTED_LANGUAGES } from "@flexicredit/localization";
import { formatINR, rupeesToPaise } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";

export default function FlexiAiCopilotPage() {
  const router = useRouter();
  const { state, extras, assessment, language, setLanguage } = useFlexiStore();
  const dict = getDictionary(language);

  const [question, setQuestion] = useState("Explain my financial situation");
  const [detailLevel, setDetailLevel] = useState<"simple" | "detailed">("simple");
  const [showCalc, setShowCalc] = useState(false);
  const [voiceConsent, setVoiceConsent] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  // Interactive What-If Twin sliders inside Copilot
  const [simEarningsDeltaPct, setSimEarningsDeltaPct] = useState(0);
  const [simMissedDays, setSimMissedDays] = useState(0);
  const [simEmergencyRupees, setSimEmergencyRupees] = useState(0);

  const mask = (paise: number) => (extras.hideBalances ? "₹ •••••" : formatINR(paise));

  const whatIfComparison = useMemo(
    () =>
      simulateDigitalTwin(state.profile, state.incomes, state.expenses, state.obligations, {
        ...DEFAULT_TWIN_LEVERS,
        dailyEarningsDeltaPct: simEarningsDeltaPct,
        missedWorkingDaysPerMonth: simMissedDays,
        unexpectedMedicalOrRepairPaise: rupeesToPaise(simEmergencyRupees),
      }),
    [state.profile, state.incomes, state.expenses, state.obligations, simEarningsDeltaPct, simMissedDays, simEmergencyRupees],
  );

  const hhiPct = Math.round(assessment.volatility.hhiConcentration * 100);
  const bufferMetric =
    assessment.requiredEmergencyBufferPaise > 0
      ? `${assessment.emergencyCoverageDays} days`
      : "No expenses";

  const [history, setHistory] = useState<Array<{ q: string; resp: FlexiAiResponse }>>(() => [
    {
      q: "Explain my financial situation",
      resp: buildDeterministicMultilingualExplanation({
        question: "Explain my financial situation",
        language,
        detailLevel: "simple",
        profileName: state.profile.displayName,
        assessment,
      }),
    },
  ]);

  const suggestedPrompts = useMemo(
    () => [
      "Explain my financial situation",
      "How much loan principal is safe for me?",
      "Explain my platform concentration risk",
      "What happens if I miss 5 working days?",
      "How much emergency savings do I have?",
      "How do work expenses affect my tax estimate?",
      "Explain my income volatility in Marathi",
    ],
    [],
  );

  function askPrompt(text = question) {
    if (!text.trim()) return;
    const targetLang =
      text.toLowerCase().includes("marathi") || text.includes("मराठी")
        ? "mr"
        : text.toLowerCase().includes("hindi") || text.includes("हिन्दी")
          ? "hi"
          : language;

    const resp = buildDeterministicMultilingualExplanation({
      question: text,
      language: targetLang,
      detailLevel,
      profileName: state.profile.displayName,
      assessment,
    });
    setHistory((prev) => [{ q: text, resp }, ...prev]);
  }

  function startVoiceInput() {
    if (!voiceConsent || typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setQuestion("Voice input is unavailable in this browser — type your question here.");
      return;
    }
    const rec = new SR();
    rec.lang = language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";
    setListening(true);
    rec.onresult = (e) => setQuestion(e.results?.[0]?.[0]?.transcript ?? "");
    rec.onend = () => setListening(false);
    rec.start();
  }

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN";
    utter.onend = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  }

  return (
    <AppShell
      title="Flexi AI"
      breadcrumbParent={{ label: "Insights", href: "/insights" }}
    >
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          {/* Context Header Card */}
          <div className="fc-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-heading text-lg font-bold text-forest flex items-center gap-2">
                  <Bot className="h-5 w-5 text-jade" />
                  <span>Flexi AI Assistant</span>
                </h1>
                <p className="text-xs text-stone">
                  Numbers are grounded strictly in verified deterministic engine outputs.
                </p>
              </div>
              <div className="flex gap-1.5 text-xs">
                {SUPPORTED_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLanguage(l.code)}
                    className={`rounded-lg border px-2.5 py-1 font-semibold ${
                      language === l.code ? "bg-forest text-white border-forest" : "bg-ivory border-hairline"
                    }`}
                  >
                    {l.nativeLabel}
                  </button>
                ))}
                <select
                  aria-label="Explanation detail level"
                  value={detailLevel}
                  onChange={(e) => setDetailLevel(e.target.value as "simple" | "detailed")}
                  className="rounded-lg border border-hairline bg-white px-2.5 py-1 font-semibold"
                >
                  <option value="simple">Simple</option>
                  <option value="detailed">Detailed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="fc-card-subtle p-3">
                <div className="text-stone">Conservative / mo</div>
                <div className="font-bold text-forest tabular-nums">{mask(assessment.conservativeMonthlyIncomePaise)}</div>
              </div>
              <div className="fc-card-subtle p-3">
                <div className="text-stone">Safe installment</div>
                <div className="font-bold text-jade tabular-nums">{mask(assessment.timelineVerifiedInstallmentPaise)}</div>
              </div>
              <div className="fc-card-subtle p-3">
                <div className="text-stone">Buffer runway</div>
                <div className="font-bold text-ink tabular-nums">{bufferMetric}</div>
              </div>
              <div className="fc-card-subtle p-3">
                <div className="text-stone">Resilience</div>
                <div className="font-bold text-forest tabular-nums">{assessment.resilienceIndex}/100</div>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") askPrompt();
                }}
                placeholder="Ask about your cash flow, budgets, or scenarios..."
                className="flex-1 rounded-xl border border-hairline bg-ivory px-3.5 py-2.5 text-sm"
              />
              <button
                type="button"
                disabled={!voiceConsent}
                onClick={startVoiceInput}
                title={voiceConsent ? "Speak question" : "Enable microphone consent below"}
                className={`rounded-xl border px-3 py-2.5 ${
                  listening ? "bg-[#FCECEC] text-[#9E3535]" : "bg-white border-hairline text-forest disabled:opacity-40"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => askPrompt()}
                className="rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold text-white hover:bg-forest-hover inline-flex items-center gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Ask</span>
              </button>
            </div>

            <label className="flex items-center gap-2 text-[11px] text-stone">
              <input type="checkbox" checked={voiceConsent} onChange={(e) => setVoiceConsent(e.target.checked)} />
              <span>Allow device speech recognition (no audio recordings are stored).</span>
            </label>

            <div className="flex flex-wrap gap-2">
              {suggestedPrompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setQuestion(p);
                    askPrompt(p);
                  }}
                  className="rounded-full border border-hairline bg-ivory px-3 py-1 text-[11px] font-medium text-forest hover:border-jade"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation History */}
          <div className="space-y-4">
            {history.map((item, idx) => (
              <div key={idx} className="fc-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone">{item.q}</span>
                  <button
                    type="button"
                    onClick={() => speakText(item.resp.summary)}
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline px-2.5 py-1 text-[11px] font-semibold text-forest"
                  >
                    {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{speaking ? "Stop" : "Listen"}</span>
                  </button>
                </div>
                <p className="text-sm text-ink leading-relaxed">{item.resp.summary}</p>
                <ul className="space-y-1 text-xs text-forest list-disc pl-4">
                  {item.resp.keyTakeaways.map((k, ki) => <li key={ki}>{k}</li>)}
                </ul>
                {item.resp.proposedScenarioAction && item.resp.proposedScenarioAction.actionType !== "none" && (
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        item.resp.proposedScenarioAction?.actionType === "run_stress_scenario" ||
                          item.resp.proposedScenarioAction?.actionType === "open_twin"
                          ? "/plan?tab=twin"
                          : "/plan",
                      )
                    }
                    className="rounded-xl bg-sage-soft border border-jade/30 px-3.5 py-2 text-xs font-semibold text-forest"
                  >
                    Preview in Plan: {item.resp.proposedScenarioAction.label} →
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Interactive What-If Sandbox + Scorecard + Glossary */}
        <div className="lg:col-span-4 space-y-4">
          <div className="fc-card p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-forest flex items-center gap-2">
              <Sliders className="h-4 w-4 text-jade" />
              <span>Instant What-If Sandbox</span>
            </h2>
            <p className="text-stone">
              Test live shifts in earnings, missed shifts, or repair shocks without altering saved records.
            </p>

            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between font-semibold text-forest mb-1">
                  <span>Daily Earnings Shift</span>
                  <span className="tabular-nums">{simEarningsDeltaPct >= 0 ? `+${simEarningsDeltaPct}%` : `${simEarningsDeltaPct}%`}</span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={5}
                  value={simEarningsDeltaPct}
                  onChange={(e) => setSimEarningsDeltaPct(Number(e.target.value))}
                  className="w-full accent-forest"
                />
              </div>

              <div>
                <div className="flex justify-between font-semibold text-forest mb-1">
                  <span>Missed Working Days / mo</span>
                  <span className="tabular-nums">{simMissedDays} days</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={simMissedDays}
                  onChange={(e) => setSimMissedDays(Number(e.target.value))}
                  className="w-full accent-forest"
                />
              </div>

              <div>
                <div className="flex justify-between font-semibold text-forest mb-1">
                  <span>Unexpected Shock (₹)</span>
                  <span className="tabular-nums">{formatINR(rupeesToPaise(simEmergencyRupees))}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={15000}
                  step={500}
                  value={simEmergencyRupees}
                  onChange={(e) => setSimEmergencyRupees(Number(e.target.value))}
                  className="w-full accent-forest"
                />
              </div>
            </div>

            <div className="fc-card-subtle p-3 space-y-1">
              <div className="flex justify-between">
                <span className="text-stone">Simulated Installment:</span>
                <span className="font-bold text-forest tabular-nums">
                  {mask(whatIfComparison.twinAssessment.timelineVerifiedInstallmentPaise)}/mo
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone">Installment Delta:</span>
                <span
                  className={`font-bold tabular-nums ${
                    whatIfComparison.deltas.installmentCapacityDiffPaise >= 0 ? "text-[#1B5E42]" : "text-[#9E3535]"
                  }`}
                >
                  {whatIfComparison.deltas.installmentCapacityDiffPaise >= 0 ? "+" : ""}
                  {mask(whatIfComparison.deltas.installmentCapacityDiffPaise)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone">Simulated Min Balance:</span>
                <span className="font-bold text-ink tabular-nums">
                  {mask(whatIfComparison.twinTimeline.minimumBalancePaise)}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const parts: string[] = [];
                  if (simEarningsDeltaPct !== 0) {
                    parts.push(`daily earnings ${simEarningsDeltaPct >= 0 ? `+${simEarningsDeltaPct}%` : `${simEarningsDeltaPct}%`}`);
                  }
                  if (simMissedDays > 0) parts.push(`${simMissedDays} missed working days`);
                  if (simEmergencyRupees > 0) parts.push(`₹${simEmergencyRupees.toLocaleString("en-IN")} unexpected shock`);
                  const label = parts.length > 0 ? parts.join(", ") : "baseline assumptions";
                  const q = `Simulate What-If: ${label}`;
                  setQuestion(q);

                  const twinInstall = formatINR(whatIfComparison.twinAssessment.timelineVerifiedInstallmentPaise);
                  const deltaPaise = whatIfComparison.deltas.installmentCapacityDiffPaise;
                  const deltaStr = `${deltaPaise >= 0 ? "+" : ""}${formatINR(deltaPaise)}`;
                  const minBal = formatINR(whatIfComparison.twinTimeline.minimumBalancePaise);
                  const twinCons = formatINR(whatIfComparison.twinAssessment.conservativeMonthlyIncomePaise);

                  const resp: FlexiAiResponse = {
                    summary: `Under your What-If scenario (${label}), simulated conservative monthly income becomes ${twinCons}, safe installment capacity is ${twinInstall}/mo (${deltaStr} vs baseline), and projected minimum cash balance reaches ${minBal}.`,
                    keyTakeaways: [
                      `Baseline vs Twin installment: ${formatINR(whatIfComparison.baselineAssessment.timelineVerifiedInstallmentPaise)} → ${twinInstall}/mo (${deltaStr})`,
                      `Simulated resilience index: ${whatIfComparison.twinAssessment.resilienceIndex}/100 (baseline ${whatIfComparison.baselineAssessment.resilienceIndex}/100)`,
                      `Minimum projected cash balance over timeline: ${minBal}`,
                    ],
                    proposedScenarioAction: {
                      actionType: "open_twin",
                      label: "Explore Full Branching Timeline in FlexiTwin Pro",
                    },
                    language,
                    source: "deterministic_fallback",
                    disclaimer: assessment.disclaimer,
                  };
                  setHistory((prev) => [{ q, resp }, ...prev]);
                }}
                className="flex-1 rounded-xl bg-forest py-2 text-xs font-semibold text-white hover:bg-forest-hover"
              >
                Explain This Scenario
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimEarningsDeltaPct(0);
                  setSimMissedDays(0);
                  setSimEmergencyRupees(0);
                }}
                className="rounded-xl border border-hairline px-3 py-2 text-xs font-semibold text-stone hover:text-forest"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="fc-card p-5 space-y-2.5 text-xs">
            <h2 className="text-sm font-bold text-forest flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-jade" />
              <span>Engine Health Signals</span>
            </h2>
            <div className="flex justify-between">
              <span className="text-stone">Volatility (CV)</span>
              <span className="font-bold text-forest tabular-nums">{assessment.volatility.coefficientOfVariationPct.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone">Source Concentration (HHI)</span>
              <span className="font-bold text-forest tabular-nums">{hhiPct}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone">Hypothetical Principal</span>
              <span className="font-bold text-jade tabular-nums">{mask(assessment.hypotheticalAffordablePrincipalPaise)}</span>
            </div>
          </div>

          <div className="fc-card p-5 space-y-3">
            <button
              type="button"
              onClick={() => setShowCalc((v) => !v)}
              className="w-full flex items-center justify-between text-sm font-bold text-forest"
            >
              <span>Calculation Basis</span>
              {showCalc ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showCalc && (
              <div className="space-y-1.5 text-xs pt-2 border-t border-hairline">
                {assessment.waterfall.map((w) => (
                  <div key={w.key} className="flex justify-between">
                    <span className="text-stone">{w.label}</span>
                    <span className="font-semibold tabular-nums">{mask(w.runningTotalPaise)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="fc-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-forest">Glossary ({language.toUpperCase()})</h2>
            <div className="space-y-2">
              {dict.glossary.slice(0, 5).map((g) => (
                <div key={g.key} className="fc-card-subtle p-3 text-xs">
                  <div className="font-bold text-forest">{g.term}</div>
                  <p className="text-stone mt-0.5">{g.simpleDefinition}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
