---
name: "SRMMUN Diplomatic Editorial"
description: "Authoritative, photography-led editorial design system for SRMMUN — An Initiative by SRMIST Delhi-NCR, uniting Midnight Navy, Antique Gold, and Warm Ivory."
---

## Overview

SRMMUN Diplomatic Editorial blends contemporary European editorial restraint with the gravitas of an international diplomatic assembly. Designed for delegates, faculty advisors, and conference leadership at SRMIST Delhi-NCR, the system prioritizes photographic storytelling, oversized serif typography, asymmetric grids, and fine architectural gold hairlines over generic college-fest cards or decorative clutter.

- **Brand Personality:** Authoritative, diplomatic, academic, contemporary.
- **Theme Polarity:** Light-first (`Warm Ivory` `#F7F5EF` ground) anchored by `Midnight Navy` (`#071D33`) structural bands and `Antique Gold` (`#C5A052`) architectural accents.
- **Negative Constraints:** No bright orange, no purple gradients, no neon colors, no generic glassmorphism (`backdrop-blur`), no excessive rounded cards, and never modify, recolor, or distort the official SRMMUN crest.

## Colors

The palette is anchored by **Midnight Navy** (`#071D33`) as the dominant institutional color, **Warm Ivory** (`#F7F5EF`) as the primary editorial canvas, and **Antique Gold** (`#C5A052`) used selectively for fine divider lines, section numbers, active navigation states, and button outlines. **Ice Blue** (`#DCEBF1`) provides subtle secondary surfaces and diplomatic accents.

```yaml
colors:
  --color-navy: "#071D33"
  --color-gold: "#C5A052"
  --color-ivory: "#F7F5EF"
  --color-charcoal: "#202A35"
  --color-slate: "#737C86"
  --color-white: "#FFFFFF"
  midnight-navy: "#071D33"
  antique-gold: "#C5A052"
  warm-ivory: "#F7F5EF"
  ice-blue: "#DCEBF1"
  deep-charcoal: "#202A35"
  slate-grey: "#737C86"
  pure-white: "#FFFFFF"
  navy-80: "#1E3248"
  navy-70: "#354860"
  gold-tint: "#FFEFD5"
  slate-accessible: "#565F69"
  border-hairline: "#D6D2C8"
  success: "#1B5E3A"
  on-success: "#FFFFFF"
  warning: "#8A5A00"
  on-warning: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  light:
    primary: "#071D33"
    on-primary: "#FFFFFF"
    secondary: "#C5A052"
    on-secondary: "#071D33"
    tertiary: "#DCEBF1"
    on-tertiary: "#071D33"
    surface: "#F7F5EF"
    on-surface: "#202A35"
    surface-variant: "#DCEBF1"
    on-surface-variant: "#354860"
    surface-card: "#FFFFFF"
    on-surface-card: "#202A35"
    outline: "#C5A052"
    outline-variant: "#D6D2C8"
```

## Typography

Display headings use **Cormorant Garamond** for editorial authority, high stroke contrast, and diplomatic gravitas. All body copy, navigation, form controls, metadata, and tabular data use **Inter** for crisp legibility across desktop and mobile viewports.

The homepage uses this responsive Cormorant/Inter scale:

- Hero: `clamp(3rem, 6vw, 5.5rem)`; Cormorant Garamond 500; line-height `1.08`.
- Section heading: `clamp(2.2rem, 4vw, 3.8rem)`; Cormorant Garamond 500; line-height `1.12`.
- Card heading: `clamp(1.5rem, 2.2vw, 2rem)`; Cormorant Garamond 600; line-height `1.18`.
- Body: `clamp(1rem, 1.1vw, 1.125rem)`; Inter 400; line-height `1.55–1.60`.
- Metadata: `clamp(0.75rem, 0.8vw, 0.875rem)`; Inter 500; uppercase with `0.12em` tracking.

Font loading uses Google Fonts preconnects plus `font-display: swap` in `index.html`, preserving the existing Cormorant Garamond and Inter fallbacks. Navigation and button labels use Inter 600. Section numbers and eyebrows use Inter 500 with restrained uppercase tracking.

```yaml
typography:
  display-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 64px
    fontWeight: 500
    lineHeight: 68px
    letterSpacing: -1.2px
  display-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.5px
  display-md:
    fontFamily: "Cormorant Garamond"
    fontSize: 48px
    fontWeight: 500
    lineHeight: 54px
    letterSpacing: -0.8px
  display-md-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.4px
  headline-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Cormorant Garamond"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 1.2px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.8px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.6px
```

## Layout & Spacing

Desktop uses an asymmetric 12-column fixed-max-width editorial grid (`max-w-[1360px]`) with generous 24px–32px gutters and deliberate vertical rhythm between full-bleed Midnight Navy bands and Warm Ivory editorial sections. Mobile collapses cleanly to a single-column fluid layout with 20px–24px horizontal margins and zero horizontal overflow.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  section-lg: 96px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is achieved through surface polarity shifts (`Warm Ivory` `#F7F5EF`, `Pure White` `#FFFFFF`, `Ice Blue` `#DCEBF1`, `Midnight Navy` `#071D33`) and crisp 1px architectural hairlines (`Antique Gold` `#C5A052` or `#D6D2C8`) rather than drop shadows or frosted blurs.

Cards retain 2px architectural corners, thin borders, white or ivory surfaces, and modest elevation. The homepage uses the existing `gutter-*` and `section-*` spacing tokens. Interactive cards retain visible keyboard focus and native content readability.

## Shapes

Sharp, architectural corners reinforce the diplomatic editorial aesthetic. Avoid soft pill-shaped cards or heavy rounding.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Powered by **Anime.js** as the primary animation library, motion is measured, purposeful, and strictly honors `prefers-reduced-motion`. Hero headlines stagger upward cleanly, editorial rows transition smoothly on hover or tap, and conditional registration forms swap without jarring layout jumps.

The existing implementation uses Anime.js entrance/stagger reveals and IntersectionObserver section triggers. Scroll-linked globe motion uses Three.js in a hero-local canvas, and Lenis supplies optional desktop smooth scrolling. Motion remains restrained: fades, short vertical movement, small scale changes, and controlled stagger delays.

### Homepage Section 5 — Burning-Edge Card Effect

The actual homepage Section 5 is `#delegate-journey`, and only its `.journey-burning-card` articles use this effect.

- **Default:** The existing card size, content, spacing, background, border radius, and typography remain unchanged. The base border is Antique Gold at restrained opacity; particles and glow are hidden.
- **Hover/focus:** A masked conic-gradient border highlight travels around the card border with a 2.4-second linear loop. A thin amber glow activates around the border, while up to three small gold ember elements rise with an 1.8-second eased particle animation.
- **Elevation:** On fine-pointer hover or keyboard focus, the card lifts 4px and scales to `1.012`.
- **Active:** `:active` retains a brief intensified gold state without exaggerated scaling.
- **Exit:** The border and glow fade over 420–520ms and the card returns to its original position.
- **Implementation variables:** `--journey-burn-angle` controls the rotating conic-gradient edge; `cubic-bezier(0.22, 1, 0.36, 1)` controls edge and elevation transitions.
- **Touch:** Fine-pointer hover media queries gate the effect. Touch devices keep card content visible and require no hover state.
- **Reduced motion:** All burn, ember, transform, and transition animations are disabled. Focus and hover may show a static restrained border highlight.
- **Performance:** The effect uses only CSS pseudo-elements, masking, custom properties, and three DOM elements; it adds no JavaScript calculation, WebGL scene, or continuous idle animation.

```yaml
motion:
  state-change:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  surface-enter:
    duration: 420ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  hero-reveal:
    duration: 650ms
    delay: 80ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  menu-expand:
    duration: 320ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Diplomatic, precise, welcoming, and institutional. Avoid casual slang or generic hype.
- **Capitalisation:** Editorial display headlines in uppercase or title case; navigation and eyebrow labels in tracked uppercase (`0.08em–0.12em`); body copy and form labels in sentence case.
- **Action Labels:** Clear verb phrases (`Register as a Delegate`, `Explore Committees`, `Verify Email`, `Proceed to Payment`).
- **Placeholder Integrity:** Keep conference dates, venue details, committee agendas, secretariat names, and sponsor logos clearly marked as editable placeholders until confirmed by the organizing committee.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Accordion** → `@components/accordion.html` — `accordion-single`, `accordion-group`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
