export * from "./themes.js";

export const colors = {
  brand: {
    // V4 Signature Default: Espresso & Copper
    espresso: "#30251F",
    espressoHover: "#221914",
    copper: "#A66B4F",
    copperLight: "#BE8467",
    champagneSand: "#D5B79E",
    warmCream: "#F5EFE7",
    pearlWhite: "#FFFCF8",
    charcoal: "#262321",
    mutedText: "#746B65",
    softBorder: "#E3D9CF",
    // Semantic aliases preserved so V3/V4 shared modules map cleanly to Espresso & Copper
    forest: "#30251F",
    forestHover: "#221914",
    jade: "#A66B4F",
    jadeLight: "#BE8467",
    sage: "#D5B79E",
    sageSoft: "#EFE6DB",
    ivory: "#F5EFE7",
    ivoryMuted: "#EFE6DB",
    white: "#FFFCF8",
    sand: "#D5B79E",
    sandSoft: "#EFE6DB",
    ink: "#262321",
    stone: "#746B65",
    border: "#E3D9CF",
    borderStrong: "#CBBCAE",
    champagne: "#D5B79E",
    champagneSoft: "#EFE6DB",
    graphite: "#262321",
  },
  semantic: {
    sustainable: {
      text: "#1F6445",
      bg: "#E9F4EE",
      border: "#B7DAC5",
    },
    caution: {
      text: "#8C5900",
      bg: "#FDF3DF",
      border: "#E8CE96",
    },
    stress: {
      text: "#9B3434",
      bg: "#FCEBEB",
      border: "#E9BBBB",
    },
    insufficient: {
      text: "#57524E",
      bg: "#F1ECE6",
      border: "#D7CFC7",
    },
  },
  chart: {
    income: "#30251F",
    conservative: "#A66B4F",
    expense: "#D5B79E",
    obligation: "#8A5E42",
    stress: "#9B3434",
    buffer: "#A66B4F",
    bandOuter: "#EAE0D5",
    bandInner: "#D5B79E",
    baseline: "#746B65",
  },
} as const;

export const typography = {
  fontFamily: {
    heading: '"Manrope", "Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif',
    sans: '"Inter", "Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, -apple-system, sans-serif',
    devanagari: '"Noto Sans Devanagari", "Inter", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
  scale: {
    hero: { size: 46, lineHeight: 52, weight: 700 },
    h1: { size: 30, lineHeight: 38, weight: 700 },
    h2: { size: 22, lineHeight: 30, weight: 600 },
    h3: { size: 17, lineHeight: 24, weight: 600 },
    body: { size: 15, lineHeight: 22, weight: 400 },
    simpleBody: { size: 18, lineHeight: 26, weight: 500 },
    caption: { size: 12, lineHeight: 18, weight: 500 },
  },
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const layoutTokens = {
  minTouchTargetPx: 44,
  buttonHeightSmPx: 36,
  buttonHeightMdPx: 44,
  buttonHeightLgPx: 48,
  cardPaddingPx: 20,
  maxContentWidthPx: 1280,
  sidebarWidthPx: 248,
  sidebarCollapsedWidthPx: 76,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 9999,
} as const;

export const shadows = {
  card: "0 1px 2px rgba(48, 37, 31, 0.05), 0 6px 20px rgba(48, 37, 31, 0.04)",
  elevated: "0 6px 20px rgba(48, 37, 31, 0.10), 0 18px 40px rgba(48, 37, 31, 0.08)",
} as const;

export const motion = {
  durationFastMs: 150,
  durationNormalMs: 220,
  durationSlowMs: 300,
  spring: {
    damping: 20,
    stiffness: 220,
    mass: 0.9,
  },
  easing: [0.22, 1, 0.36, 1] as const,
} as const;

export const breakpoints = {
  mobileSm: 360,
  mobile: 390,
  mobileLg: 430,
  tablet: 768,
  desktopSm: 1024,
  desktop: 1280,
  desktopLg: 1440,
  desktopXl: 1920,
} as const;

export const designTokens = {
  colors,
  typography,
  spacing,
  layoutTokens,
  radii,
  shadows,
  motion,
  breakpoints,
} as const;
