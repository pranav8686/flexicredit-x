"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Compass,
  FileText,
  HelpCircle,
  Home,
  LayoutGrid,
  Menu,
  PiggyBank,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
} from "lucide-react";
import { getDictionary, SUPPORTED_LANGUAGES } from "@flexicredit/localization";
import { formatINR } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { FlexiLogo } from "./FlexiLogo";

interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
  group: "Overview" | "Financial Planning" | "Intelligence" | "Account";
}

export function AppShell({
  title,
  breadcrumbParent,
  contextualAction,
  children,
}: {
  title: string;
  breadcrumbParent?: { label: string; href: string };
  contextualAction?: { label: string; href: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    extras,
    syncHealth,
    simulatedOffline,
    setSimulatedOffline,
    language,
    setLanguage,
    interfaceMode,
    setInterfaceMode,
    workspaceScope,
    setWorkspaceScope,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    authMode,
  } = useFlexiStore();

  const dict = getDictionary(language);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);

  // Organized 9-item navigation (Section 7)
  const navItems: NavItem[] = [
    { href: "/dashboard", label: dict.nav.home, icon: Home, group: "Overview" },
    { href: "/activity", label: dict.nav.activity, icon: Activity, group: "Overview" },
    { href: "/plan", label: dict.nav.affordability, icon: ShieldCheck, group: "Financial Planning" },
    { href: "/plan?tab=twin", label: dict.nav.financialPlanner, icon: Compass, group: "Financial Planning" },
    { href: "/plan?tab=budgets", label: dict.nav.savingsAndBudgets, icon: PiggyBank, group: "Financial Planning" },
    { href: "/insights", label: dict.nav.insights, icon: BarChart3, group: "Intelligence" },
    { href: "/reports", label: dict.nav.financialReports, icon: FileText, group: "Intelligence" },
    { href: "/explore", label: "Explore Directory", icon: LayoutGrid, group: "Intelligence" },
    { href: "/profile", label: dict.nav.settings, icon: Settings, group: "Account" },
    { href: "/help", label: dict.nav.helpAndSupport, icon: HelpCircle, group: "Account" },
  ];

  const groups: Array<NavItem["group"]> = ["Overview", "Financial Planning", "Intelligence", "Account"];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const unreadCount = state.notifications.filter((n) => !n.read && !n.dismissed).length;

  const syncBadge =
    simulatedOffline || syncHealth.status === "offline_pending"
      ? { icon: CloudOff, label: simulatedOffline ? dict.sync.offline : dict.sync.pendingChanges, cls: "bg-[#FCECEC] text-[#9E3535] border-[#ECC0C0]" }
      : syncHealth.status === "synchronizing"
        ? { icon: RefreshCw, label: dict.sync.synchronizing, cls: "bg-[#FDF4E2] text-[#8F5A00] border-[#EED39B]" }
        : { icon: Cloud, label: dict.sync.connected, cls: "bg-[#E9F5EE] text-[#1B5E42] border-[#B7DFC7]" };
  const SyncIcon = syncBadge.icon;

  // Global search across features AND user's own authorized financial records
  const searchResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const featureHits = [
      ...navItems.map((n) => ({ label: n.label, sub: n.group, href: n.href })),
      { label: dict.nav.aiCopilot, sub: "Intelligence · Voice & Text", href: "/copilot" },
      { label: "Flexi Business & Invoices", sub: "Activity · Business P&L", href: "/activity?tab=business" },
      { label: "Flexi Subscriptions", sub: "Activity · Recurring Tracker", href: "/activity?tab=subscriptions" },
      { label: "Flexi Lens Document Import", sub: "Activity · Statements & Receipts", href: "/activity?tab=lens" },
      { label: "FlexiTwin Pro & Life Events", sub: "Plan · Scenario Branching", href: "/plan?tab=twin" },
      { label: "Flexi Recovery Planner", sub: "Plan · Disruption Shield", href: "/plan?tab=recovery" },
      { label: "Flexi Compare & Trade-Offs", sub: "Plan · Universal Comparison", href: "/plan?tab=compare" },
      { label: "Flexi Travel Planner", sub: "Plan · Trip Reserve", href: "/plan?tab=travel" },
      { label: "Flexi Wrapped & Vault", sub: "Insights · Summary & Documents", href: "/insights?tab=wrapped" },
      { label: "Flexi Passport PDF", sub: "Insights · Financial Profile", href: "/insights?tab=vault" },
      { label: "Flexi Calculator (11 Tools)", sub: "Explore · Financial Math", href: "/explore?tab=calculator" },
      { label: "Flexi Tax Estimator (India)", sub: "Explore · Versioned FY Slabs", href: "/explore?tab=tax" },
      { label: "Flexi Learn & Coach", sub: "Explore · EN / HI / MR Lessons", href: "/explore?tab=learn" },
      { label: "Signature Themes & Dark Mode", sub: "Profile · Appearance", href: "/profile" },
      { label: "Flexi Family Workspaces", sub: "Profile · Shared Goals", href: "/profile?tab=family" },
      { label: dict.nav.securityCenter, sub: "Profile", href: "/profile?tab=security" },
      { label: dict.nav.privacyCenter, sub: "Profile", href: "/profile?tab=privacy" },
    ].filter((i) => !q || i.label.toLowerCase().includes(q) || i.sub.toLowerCase().includes(q));

    const txHits = !q
      ? []
      : [
          ...state.incomes
            .filter((i) => i.sourceName.toLowerCase().includes(q) || i.description.toLowerCase().includes(q))
            .slice(0, 4)
            .map((i) => ({
              label: `${i.sourceName} (+${formatINR(i.amountPaise)})`,
              sub: `Income · ${i.date}`,
              href: "/activity",
            })),
          ...state.expenses
            .filter((e) => e.category.toLowerCase().includes(q) || e.description.toLowerCase().includes(q))
            .slice(0, 4)
            .map((e) => ({
              label: `${e.category.replace(/_/g, " ")} (-${formatINR(e.amountPaise)})`,
              sub: `Expense · ${e.date}`,
              href: "/activity",
            })),
          ...extras.savedPlans
            .filter((p) => p.title.toLowerCase().includes(q))
            .slice(0, 3)
            .map((p) => ({
              label: p.title,
              sub: "Saved Plan",
              href: "/plan",
            })),
        ];

    return { featureHits: featureHits.slice(0, 7), txHits };
  }, [cmdQuery, navItems, dict.nav, state.incomes, state.expenses, extras.savedPlans]);

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      <div className="flex flex-1 min-w-0">
        {/* Desktop Sidebar (sticky full-height so nav never scrolls out of view) */}
        <aside
          aria-label="Primary Workspace Navigation"
          className={`no-print hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col border-r border-hairline bg-white transition-all duration-200 shrink-0 ${
            sidebarCollapsed ? "w-[76px]" : "w-[248px]"
          }`}
        >
          <div className="flex items-center justify-between px-4 h-16 border-b border-hairline">
            <Link href="/" className="focus:outline-none">
              <FlexiLogo compact={sidebarCollapsed} />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="rounded-lg p-1.5 text-stone hover:bg-ivory hover:text-forest"
            >
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-5">
            {groups.map((group) => (
              <div key={group}>
                {!sidebarCollapsed && (
                  <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone">
                    {group}
                  </div>
                )}
                <ul className="space-y-1">
                  {navItems
                    .filter((i) => i.group === group)
                    .map((item) => {
                      const baseHref = item.href.split("?")[0];
                      const active = pathname === baseHref && !item.href.includes("?");
                      const Icon = item.icon;
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            title={item.label}
                            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors min-h-[42px] ${
                              active
                                ? "bg-forest text-white"
                                : "text-ink hover:bg-ivory hover:text-forest"
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                          </Link>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
          </nav>

          {!sidebarCollapsed && (
            <div className="p-3 border-t border-hairline">
              <Link
                href="/copilot"
                className="flex items-center justify-between rounded-xl bg-sage-soft px-3 py-2.5 text-xs font-semibold text-forest hover:bg-sage transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-jade" />
                  <span>{dict.nav.aiCopilot}</span>
                </span>
                <Bot className="h-4 w-4 text-jade" />
              </Link>
            </div>
          )}
        </aside>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Navigation Bar */}
          <header className="no-print sticky top-0 z-30 border-b border-hairline bg-white/95 backdrop-blur px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden shrink-0 rounded-xl border border-hairline p-2 text-forest hover:bg-ivory min-touch flex items-center justify-center"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-stone flex items-center gap-1.5 min-w-0">
                  <Link href="/dashboard" className="hidden xl:inline hover:text-forest shrink-0">FlexiCredit</Link>
                  {breadcrumbParent && (
                    <>
                      <span className="hidden xl:inline shrink-0">/</span>
                      <Link href={breadcrumbParent.href} className="hidden sm:inline hover:text-forest truncate max-w-[120px]">
                        {breadcrumbParent.label}
                      </Link>
                      <span className="hidden sm:inline shrink-0">/</span>
                    </>
                  )}
                  {!breadcrumbParent && <span className="hidden xl:inline shrink-0">/</span>}
                  <span className="font-semibold text-forest truncate">{title}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Global Search */}
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                aria-label="Search transactions or plans"
                className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-hairline bg-ivory px-2.5 xl:px-3 py-2 text-xs text-stone hover:border-jade hover:text-forest"
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden xl:inline">Search...</span>
                <kbd className="hidden xl:inline rounded bg-white px-1.5 py-0.5 text-[10px] border border-hairline">Ctrl+K</kbd>
              </button>

              {/* Contextual Quick Action */}
              <Link
                href={contextualAction?.href ?? "/activity?add=1"}
                className="hidden xl:inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-hover shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{contextualAction?.label ?? dict.simpleActions.addIncome}</span>
              </Link>

              {/* Sync Indicator */}
              <button
                type="button"
                onClick={() => setSimulatedOffline(!simulatedOffline)}
                title={`${syncBadge.label} — click to test offline pending queue`}
                aria-label={`Sync status: ${syncBadge.label}`}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 xl:px-2.5 py-2 text-xs font-semibold shrink-0 ${syncBadge.cls}`}
              >
                <SyncIcon className={`h-3.5 w-3.5 ${syncHealth.status === "synchronizing" ? "animate-spin" : ""}`} />
                <span className="hidden xl:inline">{syncBadge.label}</span>
              </button>

              {/* AI Quick Trigger on Mobile & Tablet */}
              <Link
                href="/copilot"
                aria-label="Open Flexi AI Assistant"
                className="lg:hidden inline-flex items-center gap-1 rounded-xl bg-sage-soft border border-jade/30 px-2.5 py-2 text-xs font-semibold text-forest shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5 text-jade" />
                <span>AI</span>
              </Link>

              {/* Simple / Standard Toggle */}
              <button
                type="button"
                onClick={() => setInterfaceMode(interfaceMode === "simple" ? "professional" : "simple")}
                title="Switch between Easy Everyday Words and Full Analytics"
                className={`hidden sm:inline-flex rounded-xl border px-2.5 py-1.5 text-xs font-semibold shrink-0 ${
                  interfaceMode === "simple"
                    ? "border-forest bg-forest text-white"
                    : "border-hairline bg-ivory text-forest hover:bg-sage-soft"
                }`}
              >
                {interfaceMode === "simple" ? dict.mode.simple : dict.mode.professional}
              </button>

              {/* Language */}
              <select
                aria-label="Workspace scope"
                value={workspaceScope}
                onChange={(e) => setWorkspaceScope(e.target.value as "personal" | "business" | "combined")}
                className="hidden 2xl:inline-block rounded-xl border border-hairline bg-surface px-2 py-1.5 text-xs font-semibold text-forest"
              >
                <option value="combined">Combined</option>
                <option value="personal">Personal</option>
                <option value="business">Business</option>
              </select>

              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as "en" | "hi" | "mr")}
                className="rounded-xl border border-hairline bg-white px-1.5 sm:px-2 py-1.5 text-xs font-semibold text-forest max-w-[82px]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.nativeLabel}</option>
                ))}
              </select>

              {/* Notifications */}
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative rounded-xl border border-hairline p-2 text-forest hover:bg-ivory shrink-0"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-sand text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Profile Avatar (desktop/tablet; bottom bar provides Profile on mobile phones) */}
              <Link
                href="/profile"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-hairline px-2.5 py-1.5 text-xs font-semibold text-forest hover:bg-ivory"
              >
                <UserCircle2 className="h-4 w-4 text-jade" />
                <span className="hidden xl:inline max-w-[110px] truncate">{state.profile.displayName}</span>
              </Link>
            </div>
          </header>

          {/* Subtle Simulation Disclosure Footer Strip inside workspace */}
          <div className="no-print bg-sage-soft/50 border-b border-hairline px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3 text-[11px] text-stone">
            <span className="truncate">{dict.simulationDisclaimer}</span>
            <span className="shrink-0 font-mono text-[10px] text-forest">
              {authMode === "firebase_cloud" ? "Cloud Synced" : "Sample Workspace"}
            </span>
          </div>

          <main
            className={`flex-1 p-4 sm:p-6 lg:p-8 pb-28 sm:pb-28 lg:pb-8 max-w-[1280px] w-full mx-auto ${
              interfaceMode === "simple" ? "text-base" : "text-sm"
            }`}
          >
            {children}
          </main>
        </div>
      </div>

      {/* Native-Style Mobile & Tablet Fixed Bottom Tab Bar (iOS / Android Ready) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-hairline bg-white/95 backdrop-blur-md px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(48,37,31,0.06)]"
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 gap-1">
          {(
            [
              { href: "/dashboard", label: dict.nav.home, icon: Home },
              { href: "/activity", label: dict.nav.activity, icon: Activity },
              { href: "/plan", label: dict.nav.plan, icon: ShieldCheck, highlight: true },
              { href: "/insights", label: dict.nav.insights, icon: BarChart3 },
              { href: "/profile", label: dict.nav.profile, icon: UserCircle2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-1 text-[11px] font-semibold transition-colors min-h-[48px] ${
                  active
                    ? "text-forest bg-sage-soft/70"
                    : "highlight" in tab && tab.highlight
                      ? "text-jade hover:bg-ivory"
                      : "text-stone hover:text-forest"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-forest" : ""}`} aria-hidden="true" />
                <span className="truncate max-w-full">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-xl">
            <div className="flex items-center justify-between p-4 border-b border-hairline">
              <FlexiLogo />
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-4">
              {groups.map((group) => (
                <div key={group}>
                  <div className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-stone">{group}</div>
                  {navItems
                    .filter((i) => i.group === group)
                    .map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-ink hover:bg-ivory"
                        >
                          <Icon className="h-4 w-4 text-jade" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                </div>
              ))}
              <div className="pt-2 border-t border-hairline space-y-2">
                <Link
                  href="/copilot"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl bg-sage-soft px-3 py-3 text-sm font-semibold text-forest"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-jade" />
                    <span>{dict.nav.aiCopilot}</span>
                  </span>
                  <Bot className="h-4 w-4 text-jade" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setInterfaceMode(interfaceMode === "simple" ? "professional" : "simple");
                    setMobileMenuOpen(false);
                  }}
                  className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 text-left text-xs font-semibold text-forest"
                >
                  Switch to {interfaceMode === "simple" ? dict.mode.professional : dict.mode.simple} mode
                </button>
              </div>
            </nav>
          </div>
        </div>
      )}

      {/* Global Search / Command Palette */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/40"
          onClick={() => setCmdOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Global search and command palette"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-hairline shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 px-4 py-3 border-b border-hairline">
              <Search className="h-4 w-4 text-stone" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Search pages, transactions, categories, or saved plans..."
                className="w-full text-sm focus:outline-none"
              />
              <button type="button" onClick={() => setCmdOpen(false)} className="text-xs text-stone">ESC</button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-2">
              {searchResults.featureHits.map((item) => (
                <button
                  key={item.href + item.label}
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    router.push(item.href);
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm hover:bg-ivory"
                >
                  <span className="font-medium text-ink">{item.label}</span>
                  <span className="text-xs text-stone">{item.sub}</span>
                </button>
              ))}
              {searchResults.txHits.length > 0 && (
                <div className="pt-2 border-t border-hairline">
                  <div className="px-3 py-1 text-[11px] font-semibold uppercase text-stone">Your Records</div>
                  {searchResults.txHits.map((tx, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push(tx.href);
                      }}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-ivory"
                    >
                      <span className="font-semibold text-forest">{tx.label}</span>
                      <span className="text-stone">{tx.sub}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed right-4 top-20 z-40 w-96 max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-hairline shadow-2xl p-4">
          <div className="flex items-center justify-between pb-3 border-b border-hairline">
            <span className="font-semibold text-forest text-sm">Alerts & Insights</span>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button type="button" onClick={markAllNotificationsRead} className="text-xs font-semibold text-jade hover:underline">
                  Mark all read
                </button>
              )}
              <button type="button" onClick={() => setNotifOpen(false)} aria-label="Close notifications" className="text-stone hover:text-forest">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto">
            {state.notifications.length === 0 ? (
              <p className="text-xs text-stone py-6 text-center">You&apos;re all caught up.</p>
            ) : (
              state.notifications.map((n) => (
                <div key={n.id} className={`rounded-xl border p-3 text-xs ${n.read ? "bg-ivory/50 border-hairline" : "bg-sage-soft/50 border-jade/30"}`}>
                  <div className="font-semibold text-forest flex items-center justify-between gap-2">
                    <span>{n.title}</span>
                    <button type="button" onClick={() => dismissNotification(n.id)} aria-label="Dismiss" className="text-stone hover:text-forest">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-stone mt-1 leading-relaxed">{n.message}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <Link
                      href={n.deepLink}
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                      }}
                      className="font-semibold text-jade hover:underline"
                    >
                      Open →
                    </Link>
                    {!n.read && (
                      <button type="button" onClick={() => markNotificationRead(n.id)} className="text-stone hover:text-forest">
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
