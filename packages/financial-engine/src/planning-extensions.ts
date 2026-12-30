import type {
  AffordabilityAssessment,
  ExpenseRecord,
  IncomeRecord,
  LearnLesson,
  LifeEventScenarioInput,
  LifeEventScenarioResult,
  ObligationRecord,
  OpportunityScenarioInput,
  OpportunityScenarioResult,
  RecoveryPlanInput,
  RecoveryPlanResult,
  SavingsGoal,
  TravelPlanInput,
  TravelPlanResult,
  UserProfile,
  WrappedReviewSummary,
} from "@flexicredit/shared-types";
import { calculatePeriodicInstallmentPaise, totalInstallmentsForDuration } from "@flexicredit/utilities";

export function planFinancialRecovery(
  assessment: AffordabilityAssessment,
  input: RecoveryPlanInput,
): RecoveryPlanResult {
  const weeklyIncomeEstimate = Math.round(assessment.conservativeMonthlyIncomePaise / 4.33);
  const lostIncomePaise = Math.round(weeklyIncomeEstimate * Math.max(0, input.lostIncomeWeeks));
  const extraOperating = Math.round(
    (assessment.monthlyBusinessCostsPaise * Math.max(0, input.operatingCostIncreasePct)) / 100,
  );
  const totalShockPaise = lostIncomePaise + Math.max(0, input.emergencyMedicalOrRepairPaise) + extraOperating;

  const essentialCutFactor = 1 - Math.min(40, Math.max(0, input.essentialCutPct)) / 100;
  const revisedEssentialMonthlyPaise = Math.round(
    assessment.monthlyEssentialExpensesPaise * essentialCutFactor,
  );
  const dailyEssential = Math.max(1, Math.round(revisedEssentialMonthlyPaise / 30));
  const reserveCoverageDays = Math.round(assessment.availableLiquidityPaise / dailyEssential);

  const projectedShortfallPaise = Math.max(0, totalShockPaise - assessment.availableLiquidityPaise);
  const monthlyBaselineNet = Math.max(
    1,
    assessment.conservativeMonthlyIncomePaise -
      revisedEssentialMonthlyPaise -
      assessment.monthlyBusinessCostsPaise -
      assessment.monthlyExistingObligationsPaise,
  );
  const estimatedRecoveryMonths =
    projectedShortfallPaise === 0
      ? Math.max(1, Math.ceil(totalShockPaise / monthlyBaselineNet))
      : Math.min(36, Math.ceil((totalShockPaise - assessment.availableLiquidityPaise) / monthlyBaselineNet) + 1);

  const revisedSafeInstallmentPaise =
    projectedShortfallPaise > 0
      ? Math.round(assessment.timelineVerifiedInstallmentPaise * 0.45)
      : Math.round(assessment.timelineVerifiedInstallmentPaise * 0.75);

  const recommendedActions: string[] = [];
  if (projectedShortfallPaise > 0) {
    recommendedActions.push(
      `Protect essential monthly floor first; pause non-essential outflows until reserve gap closes.`,
    );
  }
  if (input.payoutDelayDays >= 5) {
    recommendedActions.push(
      `Align hypothetical due dates at least ${input.payoutDelayDays + 2} days after typical platform settlement.`,
    );
  }
  recommendedActions.push(
    `Rebuild a minimum ${Math.round(revisedEssentialMonthlyPaise / 100)} INR buffer before taking additional obligations.`,
  );

  return {
    totalShockPaise,
    availableReservePaise: assessment.availableLiquidityPaise,
    reserveCoverageDays,
    projectedShortfallPaise,
    estimatedRecoveryMonths,
    revisedEssentialMonthlyPaise,
    revisedSafeInstallmentPaise,
    recommendedActions,
    disclaimer:
      "Simulated stress-recovery estimate based on user-entered disruption assumptions. Does not guarantee financial recovery outcomes.",
  };
}

export function evaluateIncomeOpportunity(
  assessment: AffordabilityAssessment,
  input: OpportunityScenarioInput,
): OpportunityScenarioResult {
  const expectedNet = input.extraMonthlyRevenuePaise - input.extraOperatingCostPaise;
  const haircut = 1 - Math.min(80, Math.max(0, input.uncertaintyHaircutPct)) / 100;
  const conservativeRevenue = Math.round(input.extraMonthlyRevenuePaise * haircut);
  const netMonthlyGainConservativePaise = conservativeRevenue - input.extraOperatingCostPaise;
  const paybackMonths =
    input.upfrontEquipmentPaise <= 0
      ? 0
      : netMonthlyGainConservativePaise > 0
        ? Math.ceil(input.upfrontEquipmentPaise / netMonthlyGainConservativePaise)
        : null;
  const improvedSurplusPaise = assessment.availableConservativeSurplusPaise + netMonthlyGainConservativePaise;
  const tradeOffSummary =
    netMonthlyGainConservativePaise <= 0
      ? `Under a ${input.uncertaintyHaircutPct}% conservative haircut, added operating costs offset the extra revenue.`
      : paybackMonths && paybackMonths > 12
        ? `Net conservative gain is positive, but upfront cost takes ~${paybackMonths} months to recover.`
        : `Estimated conservative net improvement with ${paybackMonths ?? 0}-month upfront payback under current assumptions.`;

  return {
    netMonthlyGainExpectedPaise: expectedNet,
    netMonthlyGainConservativePaise,
    paybackMonths,
    improvedSurplusPaise,
    tradeOffSummary,
  };
}

export function planLifeEventScenario(
  profile: UserProfile,
  assessment: AffordabilityAssessment,
  input: LifeEventScenarioInput,
): LifeEventScenarioResult {
  const creditShare = Math.min(90, Math.max(0, input.useHypotheticalCreditPct)) / 100;
  const hypotheticalLoanPaise = Math.round(input.upfrontCostPaise * creditShare);
  const savingsNeededUpfrontPaise = Math.max(0, input.upfrontCostPaise - hypotheticalLoanPaise);

  const count = totalInstallmentsForDuration(Math.max(1, input.horizonMonths), "monthly");
  const estimatedMonthlyInstallmentPaise = calculatePeriodicInstallmentPaise(
    hypotheticalLoanPaise,
    input.loanAnnualInterestBps,
    count,
    "monthly",
  );

  const adjustedIncome = Math.round(
    assessment.conservativeMonthlyIncomePaise * (1 + input.incomeDeltaPct / 100),
  );
  const adjustedSurplus =
    adjustedIncome -
    assessment.monthlyEssentialExpensesPaise -
    assessment.monthlyBusinessCostsPaise -
    assessment.monthlyExistingObligationsPaise -
    input.ongoingMonthlyChangePaise;

  const monthlySavingPower = Math.max(1, adjustedSurplus);
  const remainingUpfrontGap = Math.max(0, savingsNeededUpfrontPaise - profile.currentLiquidBalancePaise);
  const recommendedPreSaveMonths = remainingUpfrontGap === 0 ? 0 : Math.ceil(remainingUpfrontGap / monthlySavingPower);

  const postEventSurplusAfterInstallment = adjustedSurplus - estimatedMonthlyInstallmentPaise;
  const postEventMinimumBufferPaise = Math.max(
    0,
    profile.emergencyFundBalancePaise - remainingUpfrontGap + postEventSurplusAfterInstallment,
  );

  const stressLevel =
    postEventSurplusAfterInstallment < 0
      ? "high_stress"
      : postEventSurplusAfterInstallment < Math.round(assessment.monthlyEssentialExpensesPaise * 0.1)
        ? "caution"
        : "sustainable";

  const guidance =
    stressLevel === "high_stress"
      ? "Projected monthly cash flow turns negative under these assumptions. Increase upfront savings or extend duration."
      : stressLevel === "caution"
        ? "Manageable in stable months, though your safety margin becomes narrow. Build an added emergency buffer first."
        : "Fits within conservative projected surplus while keeping essential living costs protected.";

  return {
    savingsNeededUpfrontPaise,
    hypotheticalLoanPaise,
    estimatedMonthlyInstallmentPaise,
    recommendedPreSaveMonths,
    postEventMinimumBufferPaise,
    stressLevel,
    guidance,
  };
}

export function calculateTravelPlan(
  assessment: AffordabilityAssessment,
  input: TravelPlanInput,
): TravelPlanResult {
  const baseTripCostPaise =
    Math.max(0, input.travelTicketPaise) +
    Math.max(0, input.accommodationPaise) +
    Math.max(0, input.transportLocalPaise) +
    Math.max(0, input.foodPaise) +
    Math.max(0, input.activitiesPaise);
  const emergencyBufferPaise = Math.round((baseTripCostPaise * Math.max(0, input.emergencyReservePct)) / 100);
  const totalRequiredPaise = baseTripCostPaise + emergencyBufferPaise;
  const months = Math.max(1, input.monthsUntilTrip);
  const requiredMonthlySavingsPaise = Math.ceil(totalRequiredPaise / months);

  const surplus = Math.max(0, assessment.availableConservativeSurplusPaise);
  const surplusImpactPct =
    surplus > 0 ? Math.round((requiredMonthlySavingsPaise / surplus) * 1000) / 10 : 100;
  const feasibleWithinMonthlySurplus = requiredMonthlySavingsPaise <= Math.round(surplus * 0.75);

  const notes: string[] = [
    `Includes ${input.emergencyReservePct}% contingency buffer (${Math.round(emergencyBufferPaise / 100)} INR) for unforeseen travel price changes.`,
  ];
  if (!feasibleWithinMonthlySurplus) {
    notes.push("Target savings pace exceeds 75% of conservative surplus; extending the savings window protects essential goals.");
  }

  return {
    baseTripCostPaise,
    emergencyBufferPaise,
    totalRequiredPaise,
    requiredMonthlySavingsPaise,
    surplusImpactPct,
    feasibleWithinMonthlySurplus,
    notes,
  };
}

export function generateWrappedReview(
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  goals: readonly SavingsGoal[],
  assessment: AffordabilityAssessment,
  period: "monthly" | "annual" = "monthly",
): WrappedReviewSummary {
  const activeInc = incomes.filter((i) => !i.deleted && !i.isReimbursementOrTransfer);
  const activeExp = expenses.filter((e) => !e.deleted && e.nature !== "transfer");

  const dates = [...activeInc, ...activeExp].map((r) => r.date).sort();
  const latest = dates[dates.length - 1] ?? "2026-12-01";
  const prefix = period === "monthly" ? latest.slice(0, 7) : latest.slice(0, 4);

  const scopedInc = activeInc.filter((i) => i.date.startsWith(prefix));
  const scopedExp = activeExp.filter((e) => e.date.startsWith(prefix));

  const totalIncomePaise = scopedInc.reduce((s, r) => s + r.amountPaise, 0);
  const totalExpensesPaise = scopedExp.reduce((s, r) => s + r.amountPaise, 0);
  const netSavingsPaise = totalIncomePaise - totalExpensesPaise;

  const byCat = new Map<string, number>();
  for (const e of scopedExp) {
    byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amountPaise);
  }
  let topExpenseCategory = "none";
  let topExpenseAmountPaise = 0;
  for (const [cat, amt] of byCat.entries()) {
    if (amt > topExpenseAmountPaise) {
      topExpenseCategory = cat;
      topExpenseAmountPaise = amt;
    }
  }

  const completedGoalsCount = goals.filter((g) => g.currentAmountPaise >= g.targetAmountPaise).length;
  const milestones: string[] = [
    `Recorded ${scopedInc.length} income entries during ${prefix}.`,
    `Emergency reserve currently covers ~${assessment.emergencyCoverageDays} days of essential expenses.`,
  ];
  if (completedGoalsCount > 0) {
    milestones.push(`Completed ${completedGoalsCount} savings goal target(s).`);
  }

  return {
    period,
    periodLabel: prefix,
    totalIncomePaise,
    totalExpensesPaise,
    netSavingsPaise,
    topExpenseCategory,
    topExpenseAmountPaise,
    completedGoalsCount,
    volatilityLabel: assessment.volatility.classification.replace(/_/g, " "),
    resilienceDeltaNote: `Simulated sustainable installment ceiling stands at ${Math.round(assessment.timelineVerifiedInstallmentPaise / 100)} INR/mo under protected cash buffer rules.`,
    milestones,
  };
}

export const FLEXI_LEARN_LESSONS: LearnLesson[] = [
  {
    id: "learn_volatility",
    topic: "volatility",
    title: {
      en: "Why Average Income Can Mislead Variable Earners",
      hi: "औसत आय अनियमित कमाई करने वालों को क्यों भ्रमित कर सकती है",
      mr: "सरासरी उत्पन्न अनियमित कमाई करणाऱ्यांची दिशाभूल का करू शकते",
    },
    summary: {
      en: "High earning weeks pull up your average, while slow weeks test whether rent and obligations still clear on time.",
      hi: "अच्छी कमाई वाले सप्ताह औसत बढ़ा देते हैं, लेकिन धीमे सप्ताह में भी ज़रूरी खर्च और किस्तें समय पर चुकानी होती हैं।",
      mr: "चांगल्या आठवड्यांमुळे सरासरी वाढते, पण कमी उत्पन्नाच्या आठवड्यातही अत्यावश्यक खर्च आणि हप्ते वेळेवर भरावे लागतात.",
    },
    example: {
      en: "If 3 weeks earn ₹6,000 and 1 week earns ₹1,000, the average is ₹4,750, yet planning for ₹3,200 keeps cash flow resilient.",
      hi: "यदि 3 सप्ताह ₹6,000 और 1 सप्ताह ₹1,000 आए, तो औसत ₹4,750 है, पर ₹3,200 मानकर योजना बनाना सुरक्षित है।",
      mr: "३ आठवडे ₹६,००० आणि १ आठवडा ₹१,००० मिळाल्यास सरासरी ₹४,७५० होते, पण ₹३,२०० गृहीत धरून नियोजन करणे सुरक्षित ठरते.",
    },
    quizQuestion: {
      en: "Which income baseline best protects variable earners against slow payout weeks?",
      hi: "धीमे भुगतान वाले सप्ताहों से अनियमित आय वालों को कौन सा आधार सबसे बेहतर बचाता है?",
      mr: "कमी उत्पन्नाच्या आठवड्यांपासून अनियमित उत्पन्न असणाऱ्यांचे संरक्षण कोणती पद्धत करते?",
    },
    quizOptions: {
      en: ["Best peak week", "Conservative lower-percentile income", "Annual maximum"],
      hi: ["सबसे अधिक कमाई वाला सप्ताह", "रूढ़िवादी निचली-प्रतिशत आय", "वार्षिक अधिकतम"],
      mr: ["सर्वोत्तम आठवडा", "सावधगिरीचा खालचा उत्पन्न स्तर", "वार्षिक कमाल"],
    },
    correctIndex: 1,
    badgeTitle: "Volatility Literacy",
  },
  {
    id: "learn_buffer",
    topic: "emergency",
    title: {
      en: "The Cash-Flow Timing Buffer",
      hi: "कैश-फ्लो समय बफ़र",
      mr: "रोख प्रवाह वेळेचा बफर",
    },
    summary: {
      en: "Even when monthly totals look positive, a bill due 3 days before a platform payout can trigger liquidity stress.",
      hi: "मासिक कुल सकारात्मक होने पर भी, भुगतान से 3 दिन पहले आने वाला बिल नकदी तनाव पैदा कर सकता है।",
      mr: "मासिक एकूण आकडे सकारात्मक असले तरी, पेआउटच्या ३ दिवस आधी आलेले बिल रोख तुटवडा निर्माण करू शकते.",
    },
    example: {
      en: "Keeping 14–30 days of essential expenses in liquid reserves absorbs payout delays safely.",
      hi: "14–30 दिनों के आवश्यक खर्च का नकद रिज़र्व भुगतान में देरी को संभाल लेता है।",
      mr: "१४–३० दिवसांच्या अत्यावश्यक खर्चाचा राखीव निधी पेआउट उशीर सहज पेलतो.",
    },
    quizQuestion: {
      en: "Why might a positive monthly surplus still experience cash stress?",
      hi: "सकारात्मक मासिक अधिशेष होने पर भी नकदी तनाव क्यों हो सकता है?",
      mr: "मासिक शिल्लक सकारात्मक असूनही रोख तणाव का येऊ शकतो?",
    },
    quizOptions: {
      en: ["Repayment date lands before payout arrival", "Savings are too high", "Too few expenses"],
      hi: ["किस्त की तारीख भुगतान आने से पहले पड़ती है", "बचत बहुत अधिक है", "खर्च बहुत कम हैं"],
      mr: ["हप्त्याची तारीख पेआउट येण्यापूर्वी येते", "बचत खूप जास्त आहे", "खर्च खूप कमी आहेत"],
    },
    correctIndex: 0,
    badgeTitle: "Buffer Strategist",
  },
  {
    id: "learn_fraud",
    topic: "fraud",
    title: {
      en: "Financial Privacy & Credential Safety",
      hi: "वित्तीय गोपनीयता और क्रेडेंशियल सुरक्षा",
      mr: "आर्थिक गोपनीयता आणि सुरक्षितता",
    },
    summary: {
      en: "Never share UPI PINs, OTP codes, banking passwords, or Aadhaar/PAN images in unverified financial tools.",
      hi: "असत्यापित ऐप्स या संदेशों में कभी भी UPI पिन, OTP, बैंकिंग पासवर्ड या आधार/पैन साझा न करें।",
      mr: "असत्यापित साधनांमध्ये कधीही UPI पिन, OTP, बँक पासवर्ड किंवा आधार/पॅन शेअर करू नका.",
    },
    example: {
      en: "Verify sender domains carefully before entering verification codes.",
      hi: "सत्यापन कोड दर्ज करने से पहले प्रेषक डोमेन की जांच अवश्य करें।",
      mr: "कोड टाकण्यापूर्वी पाठवणारे डोमेन तपासून पहा.",
    },
    quizQuestion: {
      en: "Should you ever share your bank OTP or UPI PIN inside a financial planning simulator?",
      hi: "क्या आपको किसी वित्तीय योजना सिम्युलेटर में कभी अपना बैंक OTP या UPI पिन दर्ज करना चाहिए?",
      mr: "आर्थिक नियोजन सिम्युलेटरमध्ये तुम्ही कधीही बँक OTP किंवा UPI पिन टाकावा का?",
    },
    quizOptions: {
      en: ["Only on weekends", "Never", "For fast approval"],
      hi: ["केवल सप्ताहांत में", "कभी नहीं", "तेज़ स्वीकृति के लिए"],
      mr: ["फक्त आठवड्याच्या शेवटी", "कधीही नाही", "लवकर मंजुरीसाठी"],
    },
    correctIndex: 1,
    badgeTitle: "Privacy Guardian",
  },
];
