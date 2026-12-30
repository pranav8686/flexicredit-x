# FlexiCredit X V4.0 — Signature Edition Design System

## 1. Brand Essence

**Product:** `FlexiCredit X` (public wordmark: **`flexicredit`**)  
**Tagline:** *Money, made more predictable.*  
**Identity:** Signature Espresso & Copper luxury editorial fintech — restrained gradients, editorial typography, fluid motion (150–220ms), gesture-driven native mobile interactions, and multi-theme personalization.

---

## 2. Signature Palette (`Espresso & Copper` Default)

| Token | Hex | Role |
|---|---|---|
| `primary` | `#30251F` | Deep Espresso primary wallet cards, main CTAs, active tabs |
| `accent` | `#A66B4F` | Burnished Copper interactive accents, active highlights, focus rings |
| `sand` | `#D5B79E` | Champagne Sand pill fills, subtle bands, chart series |
| `bg` | `#F5EFE7` | Warm Cream application background |
| `surface` | `#FFFCF8` | Pearl White elevated card surfaces |
| `ink` | `#262321` | Charcoal primary copy & numerals |
| `mutedText` | `#746B65` | Secondary warm muted labels |
| `border` | `#E3D9CF` | Soft warm borders |

### Selectable Themes (`@flexicredit/design-tokens` -> `THEME_LIST`)
1. **Espresso & Copper** (default): `#30251F`, `#A66B4F`, `#D5B79E`, `#F5EFE7`, `#FFFCF8`
2. **Oxblood & Ivory**: `#501F2D`, `#843E4C`, `#C39B82`, `#F4EDE3`, `#FFFCF7`
3. **Titanium & Bronze**: `#343836`, `#656B65`, `#B29A73`, `#E8E7E1`, `#FAFAF7`
4. **Petrol & Sandstone**: `#163D43`, `#39777A`, `#B69C76`, `#EAE1D4`, `#FAF8F3`
5. **Mocha & Terracotta**: `#48362E`, `#AC654C`, `#D2A994`, `#EDE1D5`, `#FCF8F3`

Every theme provides independently validated **Light** and **Dark** surface tokens while keeping semantic warning colors (**Sustainable** green, **Caution** amber, **Financial Stress** muted red, **Insufficient Info** neutral) invariant in meaning.

---

## 3. Typography, Motion & Gestures

- **Fonts:** `Manrope` / `Plus Jakarta Sans` (headings), `Inter` (UI body), `Noto Sans Devanagari` (Hindi & Marathi), `JetBrains Mono` (IDs), `tabular-nums` on all INR currency figures.
- **Motion & Accessibility:** 150–220ms transitions, Reanimated spring sheets (`damping: 20, stiffness: 220`), `prefers-reduced-motion` and explicit `lowPerformanceMode` toggles, and accessible button fallbacks for every swipe/pinch/drag gesture.
