---
name: Elite Syndicate Ledger
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#3a3939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#d1c5b2'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#9a8f7e'
  outline-variant: '#4e4637'
  surface-tint: '#eac168'
  primary: '#eac168'
  on-primary: '#3f2e00'
  primary-container: '#c8a24c'
  on-primary-container: '#4e3900'
  inverse-primary: '#785a04'
  secondary: '#e4c36f'
  on-secondary: '#3e2e00'
  secondary-container: '#644d00'
  on-secondary-container: '#e0bf6b'
  tertiary: '#c8c6c5'
  on-tertiary: '#303030'
  tertiary-container: '#a9a7a7'
  on-tertiary-container: '#3d3d3c'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdf9d'
  primary-fixed-dim: '#eac168'
  on-primary-fixed: '#251a00'
  on-primary-fixed-variant: '#5b4300'
  secondary-fixed: '#ffdf92'
  secondary-fixed-dim: '#e4c36f'
  on-secondary-fixed: '#241a00'
  on-secondary-fixed-variant: '#594400'
  tertiary-fixed: '#e5e2e1'
  tertiary-fixed-dim: '#c8c6c5'
  on-tertiary-fixed: '#1b1b1b'
  on-tertiary-fixed-variant: '#474746'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
typography:
  display-lg:
    fontFamily: Kanit
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Kanit
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: 0.01em
  headline-md:
    fontFamily: Kanit
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  title-lg:
    fontFamily: Kanit
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
  body-lg:
    fontFamily: Kanit
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Kanit
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-caps:
    fontFamily: Kanit
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.1em
  stats-numeric:
    fontFamily: Kanit
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-padding: 24px
  stack-gap: 16px
  grid-gutter: 20px
  card-padding: 20px
  section-margin: 40px
---

## Brand & Style
The design system targets high-stakes virtual organizations, blending the cold efficiency of a military command center with the opulence of a luxury boutique. The aesthetic is "Paramilitary Noir"—a sophisticated mix of Glassmorphism and high-contrast Cyber-Industrial elements. It is designed to evoke a sense of power, exclusivity, and lethal precision.

The UI utilizes a dark-mode-first approach with deep charcoal surfaces, accented by "Gilded Intelligence" (Primary Gold). Every element should feel engineered, expensive, and authoritative, transforming administrative data into a prestige experience.

## Colors
The palette is dominated by a triple-black hierarchy to create depth without relying on heavy shadows. 
- **The Obsidian Base:** `#090909` serves as the canvas, providing maximum contrast for gold accents.
- **The Syndicate Gold:** Used sparingly for critical CTAs, active states, and prestige indicators. It should appear as a metallic finish rather than a flat color.
- **Functional Semantics:** Success, Danger, and Warning colors are highly saturated to cut through the dark theme, ensuring operational clarity during high-intensity management tasks.

## Typography
The system uses **Kanit** across all levels to maintain an aggressive, modern, and industrial feel. 
- **Display & Headlines:** Use semi-bold or bold weights with slight negative letter-spacing to create a "compact power" look.
- **Labels:** Use uppercase for secondary navigation and table headers to mimic military dossiers and tactical HUDs.
- **Numerics:** Financial data and gang statistics should use the `stats-numeric` style to ensure immediate legibility and impact.

## Layout & Spacing
The layout follows a strict 12-column grid for desktop dashboards, transitioning to a single-column stack for mobile/tablet views. 
- **Structure:** Use a fixed left-hand navigation sidebar (narrow, 80px-240px) to maximize the "Command Center" feel. 
- **Gaps:** Maintain a consistent 20px gutter between cards. 
- **Margins:** Heavy outer margins (24px+) are encouraged to allow the background obsidian space to frame the UI, enhancing the premium, uncluttered aesthetic.

## Elevation & Depth
Depth is achieved through material layering rather than traditional drop shadows:
- **Level 1 (Base):** `#090909` (Background).
- **Level 2 (Cards):** `#141414` with a 1px solid border of `#2A2A2A`.
- **Level 3 (Modals/Overlays):** Glassmorphic effect using `#1D1D1D` at 80% opacity with a `20px` backdrop-blur and a subtle 0.5px white inner-stroke (10% opacity) to catch "light."
- **Active State:** Elements in focus or "Active" should gain a subtle outer glow using the Primary Gold (`#C8A24C`) at 15% opacity, suggesting a powered-on electronic device.

## Shapes
The design system utilizes a "Calculated Curve" philosophy. 
- **Standard Cards:** 12px-16px corner radius.
- **Buttons & Inputs:** 8px radius for a sharper, more technical appearance.
- **Status Pills:** Fully rounded (pill-shaped) to distinguish them from actionable buttons.
Interactive elements should feature a 1px border stroke to define their boundaries against the dark background.

## Components
### Buttons
- **Primary:** Solid Gold (`#C8A24C`) with Black text. On hover, apply a slight brightness increase and a gold outer glow.
- **Secondary:** Transparent background with a Gold 1px border. Text is Gold.
- **Ghost:** Transparent with muted text; turns white/silver on hover.

### Cards
Cards must feature a subtle gradient from top-left to bottom-right (from `#1D1D1D` to `#141414`). For "Ultra-Premium" sections, add a very thin top-border in Primary Gold (2px height).

### Input Fields
Darker than the card surface (`#090909`). Border becomes Gold on focus. Placeholder text uses the Muted color.

### Data Visualization
Charts should use a "Neon Wireframe" style. Area charts should have a Gold stroke with a semi-transparent Gold fill gradient that fades to 0% at the baseline.

### Lists & Tables
Rows should have a hover state of `#1D1D1D`. Use "Monospaced" stylistic sets for numerical values in tables to keep columns aligned, maintaining the "ledger" feel.