"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { getDictionary } from "@flexicredit/localization";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { FlexiLogo } from "@/components/FlexiLogo";

export default function AuthPage() {
  const router = useRouter();
  const {
    firebaseConfigured,
    cloudUser,
    language,
    signInGoogle,
    signInEmail,
    registerEmail,
    sendEmailMagicLink,
    completeEmailMagicLinkIfPresent,
    resetPassword,
    logout,
  } = useFlexiStore();

  const dict = getDictionary(language);
  const [flow, setFlow] = useState<"choose" | "email">("choose");

  // Email flow state
  const [emailTab, setEmailTab] = useState<"signin" | "register" | "link" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Complete passwordless email link if arriving from link
  useEffect(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem("flexicredit_email_for_signin") : null;
    if (saved) {
      void completeEmailMagicLinkIfPresent(saved).then((ok) => {
        if (ok) router.push("/dashboard");
      });
    }
  }, [completeEmailMagicLinkIfPresent, router]);

  async function handleGoogle(selectAnother = false) {
    setErrorMsg(null);
    setBusy(true);
    try {
      await signInGoogle(selectAnother || true);
      router.push("/dashboard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Google sign-in could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      if (emailTab === "signin") {
        await signInEmail(email, password);
        router.push("/dashboard");
      } else if (emailTab === "register") {
        await registerEmail(email, password, displayName || "FlexiCredit Member");
        router.push("/onboarding");
      } else if (emailTab === "link") {
        await sendEmailMagicLink(email);
        setInfoMsg("Check your inbox for your sign-in link.");
      } else {
        await resetPassword(email);
        setInfoMsg("Password reset instructions sent if an account exists.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Email authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-ivory flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-[1040px] w-full mx-auto flex items-center justify-between">
        <Link href="/">
          <FlexiLogo />
        </Link>
        <Link href="/dashboard" className="text-xs font-semibold text-jade hover:underline">
          Explore sample workspace →
        </Link>
      </header>

      <main className="max-w-[460px] w-full mx-auto my-8 fc-card p-6 sm:p-8 space-y-6">
        {cloudUser && (
          <div className="rounded-xl bg-sage-soft border border-jade/30 p-3.5 text-xs space-y-2">
            <div className="font-bold text-forest">
              Signed in as {cloudUser.email ?? cloudUser.phoneNumber ?? cloudUser.uid}
            </div>
            <div className="flex gap-3">
              <Link href="/dashboard" className="font-semibold text-forest underline">
                Open Home
              </Link>
              <button type="button" onClick={() => void logout()} className="text-[#9E3535] font-semibold">
                Sign out
              </button>
            </div>
          </div>
        )}

        {!firebaseConfigured && (
          <div className="rounded-xl border border-[#EED39B] bg-[#FDF4E2] p-3 text-xs text-[#8F5A00]">
            Firebase client keys are not configured in this local build. External sign-in is disabled; you can still explore the sample workspace from Home.
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="rounded-xl border border-[#ECC0C0] bg-[#FCECEC] p-3 text-xs text-[#9E3535]">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="rounded-xl border border-[#B7DFC7] bg-[#E9F5EE] p-3 text-xs text-[#1B5E42]">
            {infoMsg}
          </div>
        )}

        {flow === "choose" && (
          <div className="space-y-5">
            <div>
              <h1 className="font-heading text-2xl font-bold text-forest">{dict.auth.welcomeTitle}</h1>
              <p className="text-xs text-stone mt-1 leading-relaxed">{dict.auth.welcomeSubtitle}</p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={busy || !firebaseConfigured}
                onClick={() => void handleGoogle(false)}
                className="w-full min-touch rounded-xl bg-forest text-white text-sm font-semibold hover:bg-forest-hover disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <span>{dict.auth.continueGoogle}</span>
              </button>

              <button
                type="button"
                disabled={busy || !firebaseConfigured}
                onClick={() => void handleGoogle(true)}
                className="w-full min-touch rounded-xl border border-hairline bg-white text-forest text-xs font-semibold hover:bg-ivory disabled:opacity-50"
              >
                {dict.auth.useAnotherGoogle}
              </button>

              <button
                type="button"
                onClick={() => {
                  setFlow("email");
                  setErrorMsg(null);
                }}
                className="w-full min-touch rounded-xl border border-hairline bg-white text-ink text-sm font-semibold hover:bg-ivory flex items-center justify-center gap-2"
              >
                <Mail className="h-4 w-4 text-jade" />
                <span>{dict.auth.continueEmail}</span>
              </button>
            </div>

            <div className="pt-3 border-t border-hairline text-[11px] text-stone flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-jade shrink-0" />
              <span>
                We never ask for Google passwords, UPI PINs, Aadhaar, or real bank credentials.
              </span>
            </div>
          </div>
        )}

        {flow === "email" && (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => setFlow("choose")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone hover:text-forest"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All sign-in options</span>
            </button>

            <div className="flex gap-1 bg-ivory p-1 rounded-xl border border-hairline text-xs">
              {(
                [
                  ["signin", "Sign in"],
                  ["register", "Register"],
                  ["link", "Email link"],
                  ["reset", "Reset"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setEmailTab(k)}
                  className={`flex-1 rounded-lg py-1.5 font-semibold ${
                    emailTab === k ? "bg-forest text-white" : "text-stone"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {emailTab === "register" && (
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Full Name</label>
                  <input
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Aarav Kulkarni"
                    className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">Email address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 text-sm"
                />
              </div>

              {(emailTab === "signin" || emailTab === "register") && (
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 text-sm"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={busy || !firebaseConfigured}
                className="w-full min-touch rounded-xl bg-forest text-white text-sm font-semibold hover:bg-forest-hover disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <KeyRound className="h-4 w-4" />
                <span>
                  {emailTab === "signin"
                    ? "Sign in"
                    : emailTab === "register"
                      ? dict.auth.registerAccount
                      : emailTab === "link"
                        ? "Send sign-in link"
                        : "Send password reset"}
                </span>
              </button>
            </form>
          </div>
        )}
      </main>

      <footer className="max-w-[1040px] w-full mx-auto text-center text-[11px] text-stone space-x-4">
        <Link href="/legal/privacy" className="hover:underline">Privacy</Link>
        <Link href="/legal/terms" className="hover:underline">Terms</Link>
        <Link href="/help" className="hover:underline">Help Center</Link>
      </footer>
    </div>
  );
}
