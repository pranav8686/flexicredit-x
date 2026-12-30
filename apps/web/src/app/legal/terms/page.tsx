import React from "react";
import Link from "next/link";
import { FlexiLogo } from "@/components/FlexiLogo";

export default function TermsLegalPage() {
  return (
    <div className="min-h-screen bg-ivory text-ink p-6 sm:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/"><FlexiLogo /></Link>
        <div className="fc-card p-6 sm:p-8 space-y-4 text-sm leading-relaxed">
          <h1 className="font-heading text-2xl font-bold text-forest">Terms of Use</h1>
          <p className="text-stone">
            All affordability estimates, repayment schedules, forecasts, and stress simulations produced by FlexiCredit X are illustrative planning outputs based on synthetic data and documented mathematical assumptions.
          </p>
          <p className="text-stone">
            FlexiCredit X is not a licensed lender, credit bureau, or regulated Account Aggregator, and makes no guarantee of credit approval or financial outcome. Independent regulatory, privacy, and security review is required prior to any commercial financial deployment.
          </p>
        </div>
      </div>
    </div>
  );
}
