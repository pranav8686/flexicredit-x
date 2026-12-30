"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Palette,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  UserCircle2,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import type { AppearanceMode, FamilyRole, MockConsentRecord, ThemeId } from "@flexicredit/shared-types";
import { resolveThemePalette, THEME_LIST } from "@flexicredit/design-tokens";
import { CURATED_DEMO_SPECS } from "@flexicredit/dataset-factory";
import { SUPPORTED_LANGUAGES } from "@flexicredit/localization";
import { formatINR, rupeesToPaise } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";
import { AnimatedCounter, TiltGlassCard } from "@/components/SignatureMotion";

export default function ProfilePage() {
  const {
    state,
    extras,
    cloudUser,
    firebaseConfigured,
    linkedProviders,
    language,
    setLanguage,
    interfaceMode,
    setInterfaceMode,
    themeId,
    appearanceMode,
    resolvedPalette,
    setTheme,
    setAppearanceMode,
    updateStudioPreferences,
    createFamilyWorkspace,
    createFamilyInvite,
    acceptFamilyInviteCode,
    updateFamilyMemberRole,
    removeFamilyMember,
    addFamilySharedGoal,
    addFamilySharedBudget,
    updateProfile,
    updateSecurityPrefs,
    loadSampleProfile,
    startBlankSyntheticWorkspace,
    grantMockConsent,
    revokeMockConsent,
    linkGoogleAccount,
    linkEmailPasswordAccount,
    unlinkAuthProvider,
    changeAccountPassword,
    sendVerificationEmail,
    revokeAllSessions,
    deleteCurrentAccount,
    logout,
  } = useFlexiStore();

  const [tab, setTab] = useState<"appearance" | "family" | "security" | "privacy" | "widgets">("appearance");
  const [previewThemeId, setPreviewThemeId] = useState<ThemeId>(themeId);
  const [newFamilyName, setNewFamilyName] = useState("Household Planning");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("viewer");
  const [joinCode, setJoinCode] = useState("");
  const [famGoalTitle, setFamGoalTitle] = useState("Festival Cushion");
  const [famGoalRupees, setFamGoalRupees] = useState(25000);
  const [linkEmail, setLinkEmail] = useState("");

  useEffect(() => {
    setPreviewThemeId(themeId);
  }, [themeId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "family" || t === "security" || t === "privacy" || t === "widgets") {
      setTab(t);
    }
  }, []);
  const [linkPassword, setLinkPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Data Connections (simulated)
  const [selectedProvider, setSelectedProvider] = useState("Sahayak Synthetic Bank");

  function exportAllJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flexicredit-export-${state.profile.uid}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell title="Profile & Settings">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-forest">Profile, Security & Privacy</h1>
            <p className="text-xs text-stone">
              Manage your identity, linked sign-in methods, preferences, and simulated data connections
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-xl border border-hairline bg-surface p-1 text-xs">
            {(
              [
                ["appearance", "Appearance & Themes"],
                ["family", "Flexi Family"],
                ["security", "Security & Linking"],
                ["privacy", "Privacy & Data"],
                ["widgets", "Android Widgets"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-lg px-3 py-2 font-semibold ${
                  tab === k ? "bg-forest text-white" : "text-stone hover:text-forest"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {statusMsg && <div className="rounded-xl bg-[#E9F5EE] border border-[#B7DFC7] p-3 text-xs text-[#1B5E42]">{statusMsg}</div>}
        {errorMsg && <div className="rounded-xl bg-[#FCECEC] border border-[#ECC0C0] p-3 text-xs text-[#9E3535]">{errorMsg}</div>}

        {/* TAB 1: APPEARANCE, THEMES & ACCOUNT */}
        {tab === "appearance" && (
          <div className="space-y-6">
            {/* Personalized Theme Engine + Live Preview */}
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 fc-card p-6 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                      <Palette className="h-4 w-4 text-jade" />
                      <span>Signature Theme Engine</span>
                    </h2>
                    <p className="text-stone mt-0.5">Preview palettes below before applying. Semantic status warnings remain invariant.</p>
                  </div>
                  <div className="inline-flex rounded-xl border border-hairline bg-ivory p-1">
                    {(
                      [
                        ["light", Sun, "Light"],
                        ["dark", Moon, "Dark"],
                        ["system", Monitor, "System"],
                      ] as const
                    ).map(([m, Icon, lbl]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setAppearanceMode(m as AppearanceMode)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                          appearanceMode === m ? "bg-forest text-white" : "text-stone"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{lbl}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {THEME_LIST.map((spec) => {
                    const isActive = themeId === spec.id;
                    const isPreviewed = previewThemeId === spec.id;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => setPreviewThemeId(spec.id)}
                        className={`text-left rounded-xl p-3.5 border transition-all ${
                          isPreviewed
                            ? "border-jade bg-ivory shadow-sm"
                            : "border-hairline bg-surface hover:border-jade/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-forest">{spec.name}</span>
                          {isActive && (
                            <span className="rounded-full bg-[#E9F5EE] text-[#1F6445] px-2 py-0.5 text-[10px] font-bold">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone mt-1 line-clamp-1">{spec.subtitle}</p>
                        <div className="mt-2.5 flex items-center gap-1.5">
                          {[spec.light.primary, spec.light.accent, spec.light.sand, spec.light.bg, spec.light.surface].map(
                            (hex, idx) => (
                              <span
                                key={idx}
                                className="h-5 w-5 rounded-full border border-black/10"
                                style={{ backgroundColor: hex }}
                              />
                            ),
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <label className="flex items-center justify-between fc-card-subtle p-3">
                  <span className="flex items-center gap-2 font-semibold text-forest">
                    <Zap className="h-3.5 w-3.5 text-jade" />
                    <span>Low-performance mode (disables animations & heavy transitions)</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(extras.studioPreferences.lowPerformanceMode)}
                    onChange={(e) => {
                      updateStudioPreferences({ lowPerformanceMode: e.target.checked });
                      void updateProfile({ lowPerformanceMode: e.target.checked });
                    }}
                  />
                </label>
              </div>

              {/* Live Theme Preview Panel */}
              <div className="lg:col-span-5 fc-card p-6 space-y-4 text-xs">
                <h3 className="text-sm font-bold text-forest">Live Preview before Applying</h3>
                {(() => {
                  const preview = resolveThemePalette(previewThemeId, appearanceMode === "dark" ? "dark" : "light", false);
                  return (
                    <div
                      className="rounded-2xl p-4 border space-y-3"
                      style={{
                        backgroundColor: preview.bg,
                        borderColor: preview.border,
                        color: preview.ink,
                      }}
                    >
                      <div
                        className="rounded-xl p-4"
                        style={{ backgroundColor: preview.primary, color: preview.onPrimary }}
                      >
                        <div className="text-[11px] opacity-80">{preview.name} ({preview.mode})</div>
                        <div className="text-xl font-bold tabular-nums mt-1">₹24,800</div>
                        <div className="text-[11px] opacity-75 mt-1">Simulated Wallet Balance Preview</div>
                      </div>
                      <div
                        className="rounded-xl p-3 border flex items-center justify-between"
                        style={{ backgroundColor: preview.surface, borderColor: preview.border }}
                      >
                        <div>
                          <div className="font-bold">Delivery Payout</div>
                          <div style={{ color: preview.mutedText }}>Synthetic entry</div>
                        </div>
                        <span
                          className="rounded-full px-2.5 py-1 text-[10px] font-bold"
                          style={{
                            backgroundColor: preview.semantic.sustainable.bg,
                            color: preview.semantic.sustainable.text,
                          }}
                        >
                          Sustainable
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setTheme(previewThemeId);
                          setStatusMsg(`Applied ${preview.name} theme across web & cloud profile.`);
                        }}
                        className="w-full rounded-xl py-2.5 font-bold"
                        style={{ backgroundColor: preview.accent, color: "#FFFCF8" }}
                      >
                        {themeId === previewThemeId ? "Currently Active Theme" : `Apply ${preview.name}`}
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 fc-card p-6 space-y-4 text-xs">
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <UserCircle2 className="h-4 w-4 text-jade" />
                <span>Personal Profile</span>
              </h2>
              <div>
                <label className="block font-semibold text-forest mb-1">Display Name</label>
                <input
                  value={state.profile.displayName}
                  onChange={(e) => void updateProfile({ displayName: e.target.value })}
                  className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-forest mb-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as "en" | "hi" | "mr")}
                    className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>{l.nativeLabel}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Display View</label>
                  <select
                    value={interfaceMode}
                    onChange={(e) => setInterfaceMode(e.target.value as "professional" | "simple")}
                    className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2"
                  >
                    <option value="professional">Standard view</option>
                    <option value="simple">Simple view</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link href="/auth" className="rounded-xl border border-hairline bg-ivory px-4 py-2 font-semibold text-forest">
                  {cloudUser ? "Manage sign-in" : "Sign in to cloud account"}
                </Link>
                {cloudUser && (
                  <button type="button" onClick={() => void logout()} className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECC0C0] bg-[#FCECEC] px-4 py-2 font-semibold text-[#9E3535]">
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 fc-card p-6 space-y-4 text-xs">
              <h2 className="text-sm font-bold text-forest">Sample Profile Explorer</h2>
              <p className="text-stone leading-relaxed">
                Load an explicitly labelled 12-month sample dataset to explore planning features, or reset to a clean empty ledger.
              </p>
              <select
                aria-label="Sample synthetic profile"
                value={state.profile.demoProfileId ?? ""}
                onChange={(e) => e.target.value && void loadSampleProfile(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 font-semibold"
              >
                <option value="">Choose a sample profile...</option>
                {CURATED_DEMO_SPECS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void startBlankSyntheticWorkspace(state.profile.displayName)}
                className="rounded-xl border border-hairline bg-white px-4 py-2 font-semibold text-forest hover:bg-ivory"
              >
                Switch to Clean Empty Ledger
              </button>
            </div>
            </div>
          </div>
        )}

        {/* TAB 2: FLEXI FAMILY WORKSPACES */}
        {tab === "family" && (
          <div className="space-y-6 text-xs">
            <div className="rounded-2xl border border-hairline bg-sage-soft/60 p-4 text-forest">
              <strong>Personal Privacy Guarantee:</strong> Joining or creating a Flexi Family workspace never shares your personal ledger transactions automatically. Only shared family goals, household budgets, and trip targets live inside the shared workspace.
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 fc-card p-5 space-y-4">
                <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                  <Users className="h-4 w-4 text-jade" />
                  <span>Create or Join Shared Workspace</span>
                </h2>
                <div className="flex gap-2">
                  <input
                    value={newFamilyName}
                    onChange={(e) => setNewFamilyName(e.target.value)}
                    placeholder="Workspace name"
                    className="flex-1 rounded-xl border border-hairline bg-ivory px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const ws = createFamilyWorkspace(newFamilyName);
                      setStatusMsg(`Created workspace "${ws.name}".`);
                    }}
                    className="rounded-xl bg-forest px-3.5 py-2 font-semibold text-white"
                  >
                    Create
                  </button>
                </div>

                <div className="pt-3 border-t border-hairline space-y-2">
                  <label className="block font-semibold text-forest">Accept Invite Code</label>
                  <div className="flex gap-2">
                    <input
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                      placeholder="FX-XXXXXX"
                      className="flex-1 rounded-xl border border-hairline bg-ivory px-3 py-2 font-mono uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const ok = acceptFamilyInviteCode(joinCode);
                        if (ok) {
                          setJoinCode("");
                          setStatusMsg("Joined shared workspace.");
                        } else {
                          setErrorMsg("Invite code not found or expired.");
                        }
                      }}
                      className="rounded-xl border border-hairline bg-surface px-3.5 py-2 font-semibold text-forest"
                    >
                      Join
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                {extras.familyWorkspaces.length === 0 ? (
                  <div className="fc-card p-6 text-stone">
                    No family workspaces created yet. Create one on the left to test role-based Owner / Editor / Viewer invitations and shared household planning.
                  </div>
                ) : (
                  extras.familyWorkspaces.map((ws) => (
                    <div key={ws.id} className="fc-card p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-forest">{ws.name}</h3>
                          <div className="text-[11px] text-stone">{Object.keys(ws.members).length} member(s)</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            placeholder="Member email (optional)"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            className="rounded-lg border border-hairline bg-ivory px-2.5 py-1.5"
                          />
                          <select
                            aria-label="Invite role"
                            value={inviteRole}
                            onChange={(e) => setInviteRole(e.target.value as "editor" | "viewer")}
                            className="rounded-lg border border-hairline bg-ivory px-2 py-1.5"
                          >
                            <option value="viewer">Viewer</option>
                            <option value="editor">Editor</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const inv = createFamilyInvite(ws.id, inviteRole, inviteEmail || undefined);
                              if (inv) setStatusMsg(`Invite generated: ${inv.code} (${inv.role}, expires in 7 days).`);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-jade px-3 py-1.5 font-semibold text-white"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>Invite</span>
                          </button>
                        </div>
                      </div>

                      {ws.invites.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {ws.invites.slice(0, 3).map((inv) => (
                            <span key={inv.id} className="rounded-full bg-ivory border border-hairline px-3 py-1 font-mono text-[11px]">
                              {inv.code} · {inv.role} ({inv.status})
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="font-semibold text-forest">Members & Permissions</div>
                        {Object.values(ws.members).map((m) => (
                          <div key={m.uid} className="fc-card-subtle p-2.5 flex items-center justify-between">
                            <div>
                              <span className="font-bold text-forest">{m.displayName}</span>
                              <span className="text-stone ml-2">{m.role.toUpperCase()}</span>
                            </div>
                            {m.uid !== ws.ownerUid && (
                              <div className="flex items-center gap-2">
                                <select
                                  aria-label={`Role for ${m.displayName}`}
                                  value={m.role}
                                  onChange={(e) => updateFamilyMemberRole(ws.id, m.uid, e.target.value as FamilyRole)}
                                  className="rounded border border-hairline bg-surface px-2 py-1"
                                >
                                  <option value="editor">Editor</option>
                                  <option value="viewer">Viewer</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => removeFamilyMember(ws.id, m.uid)}
                                  className="text-[#9B3434] font-semibold"
                                >
                                  Remove
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-hairline">
                        <div>
                          <div className="font-semibold text-forest mb-1.5">Shared Goals</div>
                          {ws.sharedGoals.map((g) => (
                            <div key={g.id} className="fc-card-subtle p-2.5 mb-1.5">
                              <div className="font-bold">{g.title}</div>
                              <div className="text-stone tabular-nums">{formatINR(g.savedPaise)} / {formatINR(g.targetPaise)}</div>
                            </div>
                          ))}
                          <div className="flex flex-wrap gap-2 mt-2">
                            <input value={famGoalTitle} onChange={(e) => setFamGoalTitle(e.target.value)} className="min-w-[110px] flex-1 rounded border border-hairline bg-ivory px-2 py-1" />
                            <input type="number" value={famGoalRupees} onChange={(e) => setFamGoalRupees(Number(e.target.value))} className="w-20 shrink-0 rounded border border-hairline bg-ivory px-2 py-1" />
                            <button type="button" onClick={() => addFamilySharedGoal(ws.id, famGoalTitle, rupeesToPaise(famGoalRupees))} className="rounded bg-forest px-3 py-1 text-white font-semibold whitespace-nowrap shrink-0">+ Goal</button>
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold text-forest mb-1.5">Shared Household Budgets</div>
                          {ws.sharedBudgets.map((b) => (
                            <div key={b.id} className="fc-card-subtle p-2.5 mb-1.5">
                              <div className="font-bold">{b.title}</div>
                              <div className="text-stone tabular-nums">Limit {formatINR(b.monthlyLimitPaise)}</div>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => addFamilySharedBudget(ws.id, "Shared Utility Buffer", rupeesToPaise(5000))}
                            className="rounded border border-hairline bg-ivory px-2.5 py-1 font-semibold text-forest mt-2"
                          >
                            + Add Shared Utility Budget
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ANDROID HOME-SCREEN WIDGETS */}
        {tab === "widgets" && (
          <div className="grid lg:grid-cols-12 gap-6 text-xs">
            <div className="lg:col-span-6 fc-card p-6 space-y-4">
              <h2 className="text-sm font-bold text-forest">Android Home-Screen Widget Privacy & Settings</h2>
              <p className="text-stone leading-relaxed">
                FlexiCredit includes native Android AppWidget scaffolding configured via Expo prebuild plugin. Amounts remain masked by default on the Android home screen until you explicitly opt in below.
              </p>
              <label className="flex items-center justify-between fc-card-subtle p-3.5">
                <span className="font-semibold text-forest">Show financial figures on Android Home Widget</span>
                <input
                  type="checkbox"
                  checked={Boolean(extras.studioPreferences.androidWidgetShowBalances)}
                  onChange={(e) => {
                    updateStudioPreferences({ androidWidgetShowBalances: e.target.checked });
                    void updateProfile({ androidWidgetShowBalances: e.target.checked });
                  }}
                />
              </label>
              <p className="text-[11px] text-stone">
                Supported widgets: Overview Balance, Weekly Income, Upcoming Obligations, Savings Progress, Quick-Add Transaction Shortcut. Native APK installation requires running a native/EAS build.
              </p>
            </div>
            <div className="lg:col-span-6 fc-card p-6 space-y-3">
              <h3 className="text-sm font-bold text-forest">Widget Preview ({extras.studioPreferences.androidWidgetShowBalances ? "Amounts Visible" : "Amounts Masked by Default"})</h3>
              <TiltGlassCard
                className="rounded-2xl p-5 text-white space-y-3 border border-white/15 shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${resolvedPalette.primary} 0%, ${resolvedPalette.primaryHover} 70%, ${resolvedPalette.accent} 145%)`,
                }}
              >
                <div className="flex items-center justify-between text-xs text-white/75">
                  <span>flexicredit · Synthetic Widget</span>
                  <span>+ Add Income</span>
                </div>
                <div className="font-heading text-2xl font-bold tabular-nums">
                  <AnimatedCounter
                    valuePaise={state.profile.currentLiquidBalancePaise}
                    hidden={!extras.studioPreferences.androidWidgetShowBalances}
                    formatter={formatINR}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/15 text-[11px]">
                  <div>
                    Emergency:{" "}
                    <AnimatedCounter
                      valuePaise={state.profile.emergencyFundBalancePaise}
                      hidden={!extras.studioPreferences.androidWidgetShowBalances}
                      formatter={formatINR}
                    />
                  </div>
                  <div>Obligations: {state.obligations.length} active</div>
                </div>
              </TiltGlassCard>
            </div>
          </div>
        )}

        {/* TAB 2: SECURITY & UNIFIED ACCOUNT LINKING */}
        {tab === "security" && (
          <div className="grid lg:grid-cols-12 gap-6 text-xs">
            <div className="lg:col-span-6 fc-card p-6 space-y-4">
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-jade" />
                <span>Linked Sign-In Methods (Single UID)</span>
              </h2>
              <p className="text-stone">
                Authoritative UID: <code className="font-mono text-forest">{cloudUser?.uid ?? "local_sample_session"}</code>
              </p>

              {!firebaseConfigured || !cloudUser ? (
                <div className="fc-card-subtle p-4 text-stone">
                  Sign in via <Link href="/auth" className="text-jade font-semibold underline">/auth</Link> to link Google and email credentials onto one persistent cloud identity.
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {linkedProviders.map((p) => (
                      <div key={p.providerId} className="fc-card-subtle p-3 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-forest flex items-center gap-1.5">
                            <span>{p.label}</span>
                            {p.verified && <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E42]" />}
                          </div>
                          <div className="text-stone">{p.identifier ?? "Linked"}</div>
                        </div>
                        {linkedProviders.length > 1 && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await unlinkAuthProvider(p.providerId);
                                setStatusMsg(`Unlinked ${p.label}.`);
                              } catch (err) {
                                setErrorMsg(err instanceof Error ? err.message : "Could not unlink.");
                              }
                            }}
                            className="text-[#9E3535] font-semibold"
                          >
                            Unlink
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 pt-2 border-t border-hairline">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await linkGoogleAccount();
                          setStatusMsg("Google account linked to this profile.");
                        } catch (err) {
                          setErrorMsg(err instanceof Error ? err.message : "Google linking failed.");
                        }
                      }}
                      className="w-full rounded-xl border border-hairline bg-white py-2.5 font-semibold text-forest hover:bg-ivory"
                    >
                      Link Google Account
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <input placeholder="Email to link" value={linkEmail} onChange={(e) => setLinkEmail(e.target.value)} className="rounded-xl border border-hairline bg-ivory px-3 py-2" />
                      <input type="password" placeholder="Password" value={linkPassword} onChange={(e) => setLinkPassword(e.target.value)} className="rounded-xl border border-hairline bg-ivory px-3 py-2" />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await linkEmailPasswordAccount(linkEmail, linkPassword);
                          setStatusMsg("Email credentials linked.");
                        } catch (err) {
                          setErrorMsg(err instanceof Error ? err.message : "Email link failed.");
                        }
                      }}
                      className="w-full rounded-xl border border-hairline bg-ivory py-2 font-semibold text-forest"
                    >
                      Link Email & Password
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="lg:col-span-6 fc-card p-6 space-y-4">
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <Lock className="h-4 w-4 text-jade" />
                <span>Device & Session Security</span>
              </h2>

              <label className="flex items-center justify-between fc-card-subtle p-3">
                <span>Hide financial balances by default</span>
                <input
                  type="checkbox"
                  checked={extras.securityPrefs.hideBalancesByDefault}
                  onChange={(e) => updateSecurityPrefs({ hideBalancesByDefault: e.target.checked })}
                />
              </label>

              {cloudUser && (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await sendVerificationEmail();
                        setStatusMsg("Verification email sent.");
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : "Could not send verification email.");
                      }
                    }}
                    className="w-full rounded-xl border border-hairline bg-white py-2.5 font-semibold text-forest"
                  >
                    Send / Resend Email Verification
                  </button>

                  <div className="flex gap-2">
                    <input type="password" placeholder="New password (min 6 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="flex-1 rounded-xl border border-hairline bg-ivory px-3 py-2" />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await changeAccountPassword(newPassword);
                          setStatusMsg("Password updated.");
                          setNewPassword("");
                        } catch (err) {
                          setErrorMsg(err instanceof Error ? err.message : "Re-authenticate recently before changing password.");
                        }
                      }}
                      className="rounded-xl bg-forest px-3.5 py-2 font-semibold text-white inline-flex items-center gap-1"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Update</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await revokeAllSessions();
                        setStatusMsg("Signed out of all devices.");
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : "Requires deployed Cloud Functions.");
                      }
                    }}
                    className="w-full rounded-xl border border-hairline bg-ivory py-2.5 font-semibold text-forest inline-flex items-center justify-center gap-1.5"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Sign out all devices</span>
                  </button>
                </>
              )}

              <div className="pt-3 border-t border-hairline">
                {!confirmDelete ? (
                  <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 text-[#9E3535] font-semibold">
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete account or reset workspace</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => void deleteCurrentAccount()} className="rounded-xl bg-[#9E3535] px-4 py-2 text-white font-semibold">
                      Confirm Deletion
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-xl border border-hairline px-3 py-2 font-semibold">
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PRIVACY & SIMULATED DATA CONNECTIONS */}
        {tab === "privacy" && (
          <div className="grid lg:grid-cols-12 gap-6 text-xs">
            <div className="lg:col-span-6 fc-card p-6 space-y-4">
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <Link2 className="h-4 w-4 text-jade" />
                <span>Data Connections (Simulated Only)</span>
              </h2>
              <p className="text-stone leading-relaxed">
                Simulated consent-based data feed for exploring how scoped, revocable sharing works. Does not connect to live bank accounts.
              </p>

              <select value={selectedProvider} onChange={(e) => setSelectedProvider(e.target.value)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5">
                <option value="Sahayak Synthetic Bank">Sahayak Synthetic Bank (Simulated)</option>
                <option value="GigPay Synthetic Ledger">GigPay Synthetic Ledger (Simulated)</option>
              </select>

              <button
                type="button"
                onClick={async () => {
                  const scopes: MockConsentRecord["dataScopes"] = ["income_payouts", "expense_transactions"];
                  await grantMockConsent({
                    institutionId: "sim_provider",
                    institutionName: selectedProvider,
                    accountMaskedNumbers: ["XXXX-4821"],
                    dataScopes: scopes,
                    purpose: "Simulated affordability cash-flow planning",
                    expiryDays: 30,
                  });
                  setStatusMsg("Simulated data connection approved.");
                }}
                className="w-full rounded-xl bg-forest py-2.5 font-semibold text-white"
              >
                Approve 30-Day Simulated Connection
              </button>

              {state.consents.map((c) => (
                <div key={c.id} className="fc-card-subtle p-3.5 space-y-1.5">
                  <div className="flex justify-between font-bold text-forest">
                    <span>{c.institutionName}</span>
                    <span className="uppercase">{c.status}</span>
                  </div>
                  <div className="text-stone">Expires {c.expiresAt.slice(0, 10)} · Receipt {c.consentReceiptHash}</div>
                  {c.status === "active" && (
                    <button type="button" onClick={() => void revokeMockConsent(c.id, true)} className="text-[#9E3535] font-semibold">
                      Revoke & Remove Imported Records
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="lg:col-span-6 fc-card p-6 space-y-4">
              <h2 className="text-sm font-bold text-forest">Data Export & Legal</h2>
              <p className="text-stone leading-relaxed">
                Download your full synthetic ledger, budgets, goals, and consent history as portable JSON, or review our privacy terms.
              </p>
              <button type="button" onClick={exportAllJson} className="inline-flex items-center gap-2 rounded-xl bg-jade px-4 py-2.5 font-semibold text-white">
                <Download className="h-4 w-4" />
                <span>Export All Workspace Data (JSON)</span>
              </button>
              <div className="flex gap-4 pt-2">
                <Link href="/legal/privacy" className="text-jade font-semibold hover:underline">Privacy Policy →</Link>
                <Link href="/legal/terms" className="text-jade font-semibold hover:underline">Terms of Use →</Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
