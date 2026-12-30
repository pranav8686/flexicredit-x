import type {
  StressClassification,
  SupportedLanguage,
  VolatilityClassification,
} from "@flexicredit/shared-types";

export interface GlossaryTerm {
  key: string;
  term: string;
  simpleDefinition: string;
  example: string;
}

export interface TranslationDictionary {
  brandName: string;
  publicBrandName: string;
  tagline: string;
  secondaryTagline: string;
  simulationDisclaimer: string;
  nav: {
    home: string;
    activity: string;
    plan: string;
    insights: string;
    profile: string;
    affordability: string;
    financialPlanner: string;
    savingsAndBudgets: string;
    financialReports: string;
    dataConnections: string;
    settings: string;
    helpAndSupport: string;
    securityCenter: string;
    privacyCenter: string;
    aiCopilot: string;
  };
  sync: {
    connected: string;
    synchronizing: string;
    offline: string;
    pendingChanges: string;
  };
  mode: {
    professional: string;
    simple: string;
    switchToSimple: string;
    switchToPro: string;
  };
  simpleActions: {
    addIncome: string;
    addExpense: string;
    checkAffordability: string;
    explorePlan: string;
    askAi: string;
  };
  auth: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    continueGoogle: string;
    useAnotherGoogle: string;
    continueMobile: string;
    continueEmail: string;
    registerAccount: string;
    forgotPassword: string;
    sendOtpSms: string;
    sendOtpWhatsapp: string;
    verifyCode: string;
    changeNumber: string;
  };
  volatilityLabels: Record<VolatilityClassification, string>;
  stressLabels: Record<StressClassification, string>;
  glossary: GlossaryTerm[];
}

const en: TranslationDictionary = {
  brandName: "FlexiCredit X",
  publicBrandName: "flexicredit",
  tagline: "Money, made more predictable.",
  secondaryTagline: "Understand your income, prepare for uncertain months, and make more informed financial plans.",
  simulationDisclaimer:
    "Simulated financial planning & affordability platform using synthetic records. Not a bank, credit bureau, or loan offer.",
  nav: {
    home: "Home",
    activity: "Activity",
    plan: "Plan",
    insights: "Insights",
    profile: "Profile",
    affordability: "Affordability",
    financialPlanner: "Financial planner",
    savingsAndBudgets: "Savings and budgets",
    financialReports: "Financial reports",
    dataConnections: "Data connections",
    settings: "Settings",
    helpAndSupport: "Help and support",
    securityCenter: "Security center",
    privacyCenter: "Privacy center",
    aiCopilot: "Flexi AI",
  },
  sync: {
    connected: "Connected",
    synchronizing: "Synchronizing",
    offline: "Offline",
    pendingChanges: "Pending changes",
  },
  mode: {
    professional: "Standard view",
    simple: "Simple view",
    switchToSimple: "Switch to Simple view",
    switchToPro: "Switch to Standard view",
  },
  simpleActions: {
    addIncome: "Add income",
    addExpense: "Add expense",
    checkAffordability: "Check affordability",
    explorePlan: "Explore plan",
    askAi: "Ask Flexi AI",
  },
  auth: {
    welcomeTitle: "Sign in to FlexiCredit",
    welcomeSubtitle: "Access your synchronized cash-flow workspace across web and mobile.",
    continueGoogle: "Continue with Google",
    useAnotherGoogle: "Use another Google account",
    continueMobile: "Continue with mobile number",
    continueEmail: "Continue with email",
    registerAccount: "Create account",
    forgotPassword: "Forgot password?",
    sendOtpSms: "Send verification code via SMS",
    sendOtpWhatsapp: "Send verification code via WhatsApp",
    verifyCode: "Verify & continue",
    changeNumber: "Change mobile number",
  },
  volatilityLabels: {
    stable: "Stable earnings",
    mildly_irregular: "Mildly irregular earnings",
    moderately_volatile: "Moderately variable earnings",
    highly_volatile: "Highly variable earnings",
    insufficient_information: "More history needed",
  },
  stressLabels: {
    no_projected_issue: "Comfortable cash buffer",
    monitor: "Watch cash timing",
    caution: "Tight cash buffer",
    high_projected_stress: "Projected liquidity shortfall",
    insufficient_data: "Insufficient history",
  },
  glossary: [
    {
      key: "emi",
      term: "Installment / EMI",
      simpleDefinition: "A regular scheduled payment (weekly, fortnightly, or monthly) toward a planned amount.",
      example: "Setting aside ₹1,500 each month over 12 months.",
    },
    {
      key: "principal",
      term: "Principal",
      simpleDefinition: "The base amount planned before any illustrative interest cost is added.",
      example: "If you simulate ₹20,000, ₹20,000 is the principal.",
    },
    {
      key: "interest",
      term: "Interest",
      simpleDefinition: "The additional illustrative cost calculated over time for a repayment plan.",
      example: "At 14% annual rate, total repayment is slightly above the principal.",
    },
    {
      key: "volatility",
      term: "Income variability",
      simpleDefinition: "How much your earnings rise and dip between busy weeks and slower periods.",
      example: "Earning ₹18,000 one month and ₹9,500 the next shows high variability.",
    },
    {
      key: "cash_flow",
      term: "Cash flow",
      simpleDefinition: "When money arrives from work versus when bills and rent are due.",
      example: "A rent bill arriving days before your payout creates a timing gap.",
    },
    {
      key: "liquidity",
      term: "Available liquidity",
      simpleDefinition: "Cash accessible right now to cover essentials without borrowing urgently.",
      example: "Keeping ₹4,000 ready for groceries and fuel.",
    },
    {
      key: "emergency_buffer",
      term: "Emergency buffer",
      simpleDefinition: "Protected reserve money set aside for slow workdays, repairs, or health needs.",
      example: "Two weeks of essential household expenses kept in a savings space.",
    },
    {
      key: "obligations",
      term: "Existing obligations",
      simpleDefinition: "Fixed commitments you already pay regularly, such as an active vehicle payment.",
      example: "A ₹2,200 monthly two-wheeler payment.",
    },
  ],
};

const hi: TranslationDictionary = {
  brandName: "FlexiCredit X",
  publicBrandName: "flexicredit",
  tagline: "आपकी आय और खर्च, अब अधिक स्पष्ट।",
  secondaryTagline: "अपनी कमाई के उतार-चढ़ाव को समझें, कठिन महीनों की तैयारी करें और बेहतर वित्तीय योजना बनाएँ।",
  simulationDisclaimer:
    "सिंथेटिक रिकॉर्ड का उपयोग करने वाला सिमुलेटेड वित्तीय नियोजन और क्षमता आकलन प्लेटफ़ॉर्म। यह बैंक, क्रेडिट ब्यूरो या ऋण प्रस्ताव नहीं है।",
  nav: {
    home: "होम",
    activity: "लेन-देन",
    plan: "योजना",
    insights: "विश्लेषण",
    profile: "प्रोफ़ाइल",
    affordability: "क्षमता आकलन",
    financialPlanner: "वित्तीय प्लानर",
    savingsAndBudgets: "बचत और बजट",
    financialReports: "वित्तीय रिपोर्ट",
    dataConnections: "डेटा कनेक्शन",
    settings: "सेटिंग्स",
    helpAndSupport: "सहायता केंद्र",
    securityCenter: "सुरक्षा केंद्र",
    privacyCenter: "गोपनीयता केंद्र",
    aiCopilot: "फ्लेक्सी AI",
  },
  sync: {
    connected: "कनेक्टेड",
    synchronizing: "सिंक हो रहा है",
    offline: "ऑफ़लाइन",
    pendingChanges: "लंबित बदलाव",
  },
  mode: {
    professional: "स्टैंडर्ड व्यू",
    simple: "सरल व्यू",
    switchToSimple: "सरल व्यू पर जाएँ",
    switchToPro: "स्टैंडर्ड व्यू पर जाएँ",
  },
  simpleActions: {
    addIncome: "कमाई जोड़ें",
    addExpense: "खर्च जोड़ें",
    checkAffordability: "सुरक्षित किस्त देखें",
    explorePlan: "योजना देखें",
    askAi: "फ्लेक्सी AI से पूछें",
  },
  auth: {
    welcomeTitle: "FlexiCredit में साइन इन करें",
    welcomeSubtitle: "वेब और मोबाइल पर एक साथ सिंक होने वाला आपका वित्तीय कार्यक्षेत्र।",
    continueGoogle: "Google से जारी रखें",
    useAnotherGoogle: "दूसरा Google खाता चुनें",
    continueMobile: "मोबाइल नंबर से जारी रखें",
    continueEmail: "ईमेल से जारी रखें",
    registerAccount: "नया खाता बनाएँ",
    forgotPassword: "पासवर्ड भूल गए?",
    sendOtpSms: "SMS द्वारा कोड भेजें",
    sendOtpWhatsapp: "WhatsApp द्वारा कोड भेजें",
    verifyCode: "सत्यापित करें और जारी रखें",
    changeNumber: "मोबाइल नंबर बदलें",
  },
  volatilityLabels: {
    stable: "स्थिर आय",
    mildly_irregular: "हल्की अनियमित आय",
    moderately_volatile: "मध्यम अस्थिर आय",
    highly_volatile: "अत्यधिक अस्थिर आय",
    insufficient_information: "अधिक डेटा आवश्यक",
  },
  stressLabels: {
    no_projected_issue: "संतुलित नकदी बफ़र",
    monitor: "नकदी समय पर ध्यान दें",
    caution: "सीमित नकदी बफ़र",
    high_projected_stress: "संभावित नकदी कमी",
    insufficient_data: "अपर्याप्त इतिहास",
  },
  glossary: [
    {
      key: "emi",
      term: "किस्त / ईएमआई",
      simpleDefinition: "नियमित अंतराल (साप्ताहिक, पाक्षिक या मासिक) पर योजनाबद्ध भुगतान राशि।",
      example: "12 महीनों तक हर महीने ₹1,500 अलग रखना।",
    },
    {
      key: "principal",
      term: "मूलधन",
      simpleDefinition: "उदाहरणात्मक ब्याज जोड़ने से पहले की आधार राशि।",
      example: "₹20,000 के सिमुलेशन में मूलधन ₹20,000 है।",
    },
    {
      key: "interest",
      term: "ब्याज",
      simpleDefinition: "समय के साथ जोड़ा जाने वाला उदाहरणात्मक अतिरिक्त शुल्क।",
      example: "14% वार्षिक दर पर कुल भुगतान मूलधन से थोड़ा अधिक होता है।",
    },
    {
      key: "volatility",
      term: "आय में उतार-चढ़ाव",
      simpleDefinition: "व्यस्त और सुस्त हफ्तों के बीच आपकी कमाई में होने वाला अंतर।",
      example: "एक महीने ₹18,000 और अगले महीने ₹9,500 कमाना।",
    },
    {
      key: "cash_flow",
      term: "नकदी प्रवाह",
      simpleDefinition: "पैसा आने और जरूरी बिल चुकाने के समय का संतुलन।",
      example: "कमाई आने से पहले किराया देना पड़े तो अस्थायी कमी हो सकती है।",
    },
    {
      key: "liquidity",
      term: "उपलब्ध तरलता",
      simpleDefinition: "जरूरी खर्चों के लिए तुरंत उपलब्ध नकदी या खाता शेष।",
      example: "राशन और ईंधन के लिए ₹4,000 तैयार रखना।",
    },
    {
      key: "emergency_buffer",
      term: "आपातकालीन बफ़र",
      simpleDefinition: "कम काम वाले दिनों, मरम्मत या स्वास्थ्य जरूरतों के लिए सुरक्षित बचत।",
      example: "दो सप्ताह के जरूरी खर्चों की अलग बचत।",
    },
    {
      key: "obligations",
      term: "मौजूदा दायित्व",
      simpleDefinition: "पहले से चल रहे नियमित भुगतान जैसे वाहन की किस्त।",
      example: "हर महीने जाने वाली ₹2,200 की किस्त।",
    },
  ],
};

const mr: TranslationDictionary = {
  brandName: "FlexiCredit X",
  publicBrandName: "flexicredit",
  tagline: "तुमचे उत्पन्न आणि नियोजन, अधिक स्पष्ट.",
  secondaryTagline: "तुमच्या कमाईतील चढ-उतार समजून घ्या, अनिश्चित महिन्यांची तयारी करा आणि योग्य आर्थिक निर्णय घ्या.",
  simulationDisclaimer:
    "सिंथेटिक नोंदी वापरणारे सिम्युलेटेड आर्थिक नियोजन व क्षमता मूल्यांकन व्यासपीठ. ही बँक, क्रेडिट ब्युरो किंवा कर्ज ऑफर नाही.",
  nav: {
    home: "होम",
    activity: "व्यवहार",
    plan: "नियोजन",
    insights: "विश्लेषण",
    profile: "प्रोफाइल",
    affordability: "परवडणारी क्षमता",
    financialPlanner: "आर्थिक नियोजक",
    savingsAndBudgets: "बचत आणि बजेट",
    financialReports: "आर्थिक अहवाल",
    dataConnections: "डेटा जोडणी",
    settings: "सेटिंग्ज",
    helpAndSupport: "मदत आणि सहाय्य",
    securityCenter: "सुरक्षा केंद्र",
    privacyCenter: "गोपनीयता केंद्र",
    aiCopilot: "फ्लेक्सी AI",
  },
  sync: {
    connected: "कनेक्टेड",
    synchronizing: "सिंक होत आहे",
    offline: "ऑफलाइन",
    pendingChanges: "प्रलंबित बदल",
  },
  mode: {
    professional: "स्टँडर्ड व्ह्यू",
    simple: "सोपा व्ह्यू",
    switchToSimple: "सोप्या व्ह्यूवर जा",
    switchToPro: "स्टँडर्ड व्ह्यूवर जा",
  },
  simpleActions: {
    addIncome: "कमाई नोंदवा",
    addExpense: "खर्च नोंदवा",
    checkAffordability: "सुरक्षित हप्ता पहा",
    explorePlan: "नियोजन पहा",
    askAi: "फ्लेक्सी AI ला विचारा",
  },
  auth: {
    welcomeTitle: "FlexiCredit मध्ये साइन इन करा",
    welcomeSubtitle: "वेब आणि मोबाइलवर एकत्र सिंक होणारे तुमचे आर्थिक नियोजन खाते.",
    continueGoogle: "Google ने पुढे जा",
    useAnotherGoogle: "दुसरे Google खाते वापरा",
    continueMobile: "मोबाइल नंबरने पुढे जा",
    continueEmail: "ईमेलने पुढे जा",
    registerAccount: "नवीन खाते तयार करा",
    forgotPassword: "पासवर्ड विसरलात?",
    sendOtpSms: "SMS द्वारे कोड पाठवा",
    sendOtpWhatsapp: "WhatsApp द्वारे कोड पाठवा",
    verifyCode: "पडताळणी करा आणि पुढे जा",
    changeNumber: "मोबाइल नंबर बदला",
  },
  volatilityLabels: {
    stable: "स्थिर उत्पन्न",
    mildly_irregular: "कमी अनियमित उत्पन्न",
    moderately_volatile: "मध्यम अस्थिर उत्पन्न",
    highly_volatile: "अत्यंत अस्थिर उत्पन्न",
    insufficient_information: "अधिक माहिती आवश्यक",
  },
  stressLabels: {
    no_projected_issue: "समतोल रोख बफर",
    monitor: "रोख वेळेवर लक्ष ठेवा",
    caution: "मर्यादित रोख बफर",
    high_projected_stress: "संभाव्य रोख तूट",
    insufficient_data: "अपुरा इतिहास",
  },
  glossary: [
    {
      key: "emi",
      term: "हप्ता / ईएमआय",
      simpleDefinition: "नियमित अंतराने (आठवड्याला, पंधरवड्याला किंवा महिन्याला) नियोजित रक्कम.",
      example: "12 महिन्यांसाठी दरमहा ₹1,500 बाजूला ठेवणे.",
    },
    {
      key: "principal",
      term: "मुद्दल",
      simpleDefinition: "उदाहरणात्मक व्याज जोडण्यापूर्वीची मूळ रक्कम.",
      example: "₹20,000 सिम्युलेशनमध्ये ₹20,000 ही मुद्दल आहे.",
    },
    {
      key: "interest",
      term: "व्याज",
      simpleDefinition: "कालावधीनुसार जोडला जाणारा उदाहरणात्मक अतिरिक्त खर्च.",
      example: "14% वार्षिक दरावर एकूण परतफेड मुद्दलापेक्षा थोडी जास्त असते.",
    },
    {
      key: "volatility",
      term: "उत्पन्नातील चढ-उतार",
      simpleDefinition: "जास्त काम आणि कमी काम असलेल्या काळातील कमाईतील फरक.",
      example: "एका महिन्यात ₹18,000 आणि पुढच्या महिन्यात ₹9,500 मिळणे.",
    },
    {
      key: "cash_flow",
      term: "रोख प्रवाह",
      simpleDefinition: "पैसे येण्याची वेळ आणि बिले भरण्याच्या वेळेतील समतोल.",
      example: "कमाई येण्यापूर्वी भाडे भरावे लागल्यास तात्पुरती तूट येऊ शकते.",
    },
    {
      key: "liquidity",
      term: "उपलब्ध रोख",
      simpleDefinition: "अत्यावश्यक खर्चासाठी लगेच उपलब्ध असलेली रक्कम.",
      example: "इंधन आणि किराण्यासाठी ₹4,000 तयार ठेवणे.",
    },
    {
      key: "emergency_buffer",
      term: "आणीबाणी निधी",
      simpleDefinition: "कमी कामाचे दिवस, दुरुस्ती किंवा आजारपणासाठी बाजूला ठेवलेली बचत.",
      example: "दोन आठवड्यांच्या अत्यावश्यक खर्चाची वेगळी बचत.",
    },
    {
      key: "obligations",
      term: "सध्याच्या जबाबदाऱ्या",
      simpleDefinition: "आधीपासून सुरू असलेले नियमित हप्ते किंवा निश्चित खर्च.",
      example: "दरमहा जाणारा ₹2,200 चा दुचाकी हप्ता.",
    },
  ],
};

const dictionaries: Record<SupportedLanguage, TranslationDictionary> = { en, hi, mr };

export function getDictionary(language: SupportedLanguage): TranslationDictionary {
  return dictionaries[language] ?? en;
}

export const SUPPORTED_LANGUAGES: Array<{ code: SupportedLanguage; label: string; nativeLabel: string }> = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "mr", label: "Marathi", nativeLabel: "मराठी" },
];
