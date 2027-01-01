---
name: DATA Ledger
description: A private Thai customer ledger styled as a crisp index — white ground, tight Inter Tight display, hairline rules and one red accent, read in seconds on a phone.
colors:
  paper: "#ffffff"
  paper-dark: "#121214"
  card-white: "#ffffff"
  card-white-dark: "#121214"
  soft: "#f7f7f8"
  well: "#f1f1f3"
  rule: "#dddde0"
  rule-strong: "#c7c7ca"
  ink: "#101011"
  ink-2: "#3a3a3f"
  ink-3: "#58585c"
  ink-4: "#8e8e94"
  accent-red: "#dc1019"
  accent-red-dark: "#ff605e"
  accent-matcha: "#2f6b4a"
  accent-soda: "#2459b8"
  accent-sakura: "#b8436b"
typography:
  display:
    fontFamily: "Inter Tight, Noto Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(34px, 4.8vw, 58px)"
    fontWeight: 815
    lineHeight: 1.03
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Inter Tight, Noto Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(28px, 3.2vw, 40px)"
    fontWeight: 815
    lineHeight: 1.03
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Inter Tight, Noto Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.1
  body:
    fontFamily: "Inter, Noto Sans Thai, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  body-secondary:
    fontFamily: "Inter, Noto Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  action:
    fontFamily: "Inter, Noto Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 610
    lineHeight: 1
  label:
    fontFamily: "Inter, Noto Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 575
    lineHeight: 1.2
  micro:
    fontFamily: "Inter, Noto Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 620
    lineHeight: 1.2
  mono:
    fontFamily: "ui-monospace, SF Mono, JetBrains Mono, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  pill: "999px"
---

# Design System: DATA Ledger

## Token source

The Ledger does not own its primitives. `src/mcky-brand.css` is a **verbatim
copy** of Portal's `src/styles/mcky-brand.css` (see Portal `docs/design-tokens.md`)
and is imported first in `main.ts`. `src/app.css` only extends it and must never
redefine a brand role. When the brand file changes upstream, copy it over again.

`src/app.css` adds only:

| Extension | Why the brand does not ship it |
| --- | --- |
| Palette swap (`mochi/matcha/soda/sakura`) | Ledger-only preference; repoints `--acc*` so saved choices survive |
| `--elev`, `--r-scale` | Ledger-only Settings dials; re-express brand radius steps |
| `--rail-w`, `--tabbar-h`, `--shadow-card` | Ledger layout (rail, mobile tab bar) |
| `--warn*`, `--info*`, `--sun*` | Status roles beyond ok/danger (note marker, attention) |
| `.tap`, `.field-input`, `.fx-shine`, `.serif`… | Helpers built from roles, no literals |

## Overview

**Creative North Star: "The Crisp Index"** (inspired by [blood.so](https://blood.so))

A clean, dense directory: white ground, near-black ink, hairline rules and one
red accent (`#dc1019`, dark `#ff605e`). Clients sit in a single hairline-separated
index; tabbed dividers become the Ledger views with a 3px red underline, and a
card's face is a photo or a monogram. Typography is tight Inter Tight for
display + Inter for reading, with Noto Sans Thai at the same optical size and
tabular numerals for counts, dates and coordinates.

Red marks only: the active nav/tab, focus rings, hover edges and primary
actions. The rest stays neutral so a phone in the field can show a dozen clients
without decoration competing with the address you need.

**Key Characteristics:**
- One accent per screen; the four palettes swap accent and highlight while
  paper, ink and rules stay neutral.
- Inter Tight for names and page titles, Inter + Noto Sans Thai for everything else.
- Hairline 1px rules, 4–14px corners, flat controls with crisp borders.
- Depth is still a dial (`--elev` 0–2), but borders do most of the work.
- Look-up speed wins: copy button on every row, keyword search always in reach.

## Colors

### Primary

One accent is active at a time. The palette name is the user-facing vocabulary
(Settings → พาเลต), and only the `--acc`, `--acc-ink`, `--acc-soft` and `--acc-text` roles
change with it.

- **Blood Red** (`#dc1019`, dark `#ff605e`): the default palette.
- **Matcha Leaf** (`#2f6b4a`), **Soda Sky** (`#2459b8`), **Sakura Petal**
  (`#b8436b`): alternate accents.

### Neutral

- **Paper** (`#ffffff` / `#121214`): page ground.
- **Soft** (`#f7f7f8`), **Well** (`#f1f1f3`): subtle surfaces and pressed states.
- **Rule** (`#dddde0`) and **Rule Strong** (`#c7c7ca`): hairline dividers and borders.
- **Ink** (`#101011`), **Ink 2** (`#3a3a3f`), **Ink 3** (`#58585c`),
  **Ink 4** (`#8e8e94`): primary, secondary, metadata, placeholders.

### Status

Status colour appears only inside badges and inline toasts: green for success,
amber for note markers and warnings, red for destructive actions.

### Named Rules

**The Accent-Only Palette Rule.** A palette changes the accent only. Paper,
card, ink and rules stay neutral in every palette.

**The Brand-First Rule.** Never write a brand value as a literal in a
component; use the role. Never alias a brand role under a second name.

**The Red-Marks Rule.** The accent marks active state, focus and hover; it is
never a large background fill.

## Typography

`--font-display` (Inter Tight with Noto Sans Thai) names things — pages, shops, record titles —
while Inter + Noto Sans Thai does the reading. Thai is first-class in both.

**The Thai-Leading Rule.** Never set Thai body below 1.5 line-height; 1.55 is
the house value.

**The Tabular Rule.** Counts, coordinates, dates and ids use `font-variant-numeric: tabular-nums`.

## Layout

A fixed 216px rail on desktop and a 60px bottom tab bar below 960px. The
content column caps at 1120px (`--content-max`), with `clamp(16px, 4vw, 40px)` side padding and
a 68px top bar holding the search field.

The Ledger is one bordered card containing hairline-separated rows, each at
least 62px tall with a 40px photo/monogram, a name column and a 34px copy
button. View tabs sit as underlined dividers above the list; on phones they
flex full width.

Records and editors open as full pages (`/c/<id>`, `/edit/<id>`, `/add`)
with a pinned footer above the safe area. Nothing scrolls horizontally.

## Elevation & Depth

Cards are mostly flat with 1px borders; sheets and dialogs float clearly above.
Every shadow multiplies by `--elev` (0–2, Settings → ความลึก). At 0 the system
is completely flat and still reads through rules and fills.

## Shapes

Rectangles with 4–14px corners scaled live by `--r-scale` (0.4–1.6 from
Settings → ขอบโค้ง). Pills are reserved for toggles, counters and status
badges. A 1px hairline is the default separator.

## Components

### Buttons

- **Shape:** 8px radius, 42px tall (34px small), 16px side padding.
- **Solid:** ink fill, paper text; hover turns accent red with white text.
- **Outline:** white fill, near-black text, 1px rule-strong border; hover turns border ink.
- **Ghost / Soft / Danger:** flat fills, colour shift on hover, no gloss or lift.

### Chips & Segmented

- **Chip:** 32px, 8px radius, 1px rule border, active = ink fill.
- **Segmented (view tabs):** underlined row, 3px accent bar on the active view.

### Cards / Containers

- 1px rule border, 10px radius, white surface on paper; no heavy shadows.

### Inputs / Fields

- 42px tall, white fill, 1px rule-strong border, 6px radius.
- Focus: accent border with a 2px accent-soft ring.
- Search: 42px rectangular field in the top bar with `/` hint; `/` or `⌘K`
  focuses it from anywhere, keyword search splits on spaces and `+`.

### Navigation

- **Desktop rail:** 216px, 1px right rule, active link with 3px accent inset edge.
- **Top bar:** 68px sticky, white ground, tight wordmark, centered search field.
- **Mobile tab bar:** 60px, 1px top rule, active tab with 3px accent top bar.

### Signature Components

- **Client row:** 40px photo (96px R2 thumbnail with full-photo fallback, then
  name-hued monogram), bold shop name, customer names and branch on a second
  line, note badge (admin only, tap to read), copy button (always available).
  Hover tints the row soft with a 3px accent inset edge.
- **Monogram:** 6px-rounded square with a hue derived from the name; fallback
  identity, never decoration.
- **Dialog:** 1px border, 10px radius, flat surface over a dimmed scrim.
- **Toast:** ink pill with paper text, springs in over 320ms, above the tab bar.
- **Burst:** confirmation feedback on copy/save/add, removed entirely when
  effects are off or `prefers-reduced-motion` is set.

## Do's and Don'ts

### Do:

- Do keep one accent per screen.
- Do use 1px rules and 4–14px corners.
- Do keep the copy button, admin controls and keyword search within reach.
- Do fall back to a name-hued monogram when a photo is missing.

### Don't:

- Don't add paper grain, pixel-art backdrops, gloss gradients or faux stamps.
- Don't use red as a large background fill.
- Don't uppercase Thai labels or set Thai body tighter than 1.5 line-height.
- Don't hide the copy button behind a menu.
