import React from "react";
import Link from "next/link";
import { FlexiLogo } from "@/components/FlexiLogo";

export default function PrivacyLegalPage() {
  return (
    <div className="min-h-screen bg-ivory text-ink p-6 sm:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/"><FlexiLogo /></Link>
        <div className="fc-card p-6 sm:p-8 space-y-4 text-sm leading-relaxed">
          <h1 className="font-heading text-2xl font-bold text-forest">Privacy Notice</h1>
          <p className="text-stone">
            FlexiCredit X is a simulated financial planning and affordability assessment system. It operates on synthetic financial records and user-entered planning figures.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-stone">
            <li>We do not request or process real Aadhaar, PAN, UPI PINs, bank passwords, or live banking credentials.</li>
            <li>Cloud records are scoped strictly to your Firebase Authentication UID via Firestore Security Rules.</li>
            <li>You may export or delete your workspace records anytime from Profile → Privacy & Data.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
