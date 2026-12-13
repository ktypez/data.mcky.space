---
name: DATA Ledger
description: A private Thai customer ledger styled as a card index drawer — warm paper, ink text, one highlighter, read in seconds on a phone.
colors:
  paper: "#f7f6f2"
  paper-dark: "#121211"
  card-white: "#ffffff"
  card-white-dark: "#1a1a18"
  chalk-wash: "#fbfaf7"
  well: "#f1efea"
  rule: "#e8e6e0"
  rule-strong: "#d9d6ce"
  soft-carbon: "#141413"
  soft-carbon-dark: "#f3f2ed"
  graphite: "#4f4d48"
  faint-ink: "#8a8882"
  ghost-ink: "#b7b4ad"
  accent-ink: "#141413"
  accent-ink-dark: "#f3f2ed"
  accent-matcha: "#2f6b4a"
  accent-soda: "#2459b8"
  accent-sakura: "#b8436b"
  sunflower: "#e9a800"
  sunflower-wash: "#fcefc2"
  sunflower-deep: "#8a5a00"
  ok-green: "#2f7d4f"
  bill-amber: "#a76a00"
  link-blue: "#2b62c4"
  delete-red: "#c2412d"
typography:
  display:
    fontFamily: "Instrument Serif, Noto Serif Thai, ui-serif, Georgia, serif"
    fontSize: "clamp(34px, 4.6vw, 52px)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Instrument Serif, Noto Serif Thai, ui-serif, Georgia, serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Instrument Serif, Noto Serif Thai, ui-serif, Georgia, serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1.15
  body:
    fontFamily: "Inter, Noto Sans Thai, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "14.5px"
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
    fontWeight: 500
    lineHeight: 1
  label:
    fontFamily: "Inter, Noto Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.2
  micro:
    fontFamily: "Inter, Noto Sans Thai, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.2
  mono:
    fontFamily: "ui-monospace, SF Mono, JetBrains Mono, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
rounded:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "22px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  page: "clamp(16px, 4vw, 40px)"
components:
  button-solid:
    backgroundColor: "{colors.accent-ink}"
    textColor: "{colors.card-white}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    height: "38px"
    padding: "0 16px"
  button-solid-hover:
    backgroundColor: "{colors.graphite}"
  button-outline:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.soft-carbon}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    height: "38px"
    padding: "0 16px"
  button-ghost:
    textColor: "{colors.graphite}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    height: "38px"
    padding: "0 16px"
  chip:
    backgroundColor: "{colors.chalk-wash}"
    textColor: "{colors.graphite}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "32px"
    padding: "0 12px"
  card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.lg}"
  field-input:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.soft-carbon}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    height: "42px"
    padding: "9px 13px"
  badge:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.graphite}"
    typography: "{typography.micro}"
    rounded: "{rounded.pill}"
    height: "22px"
    padding: "0 8px"
---

# Design System: DATA Ledger

## Overview

**Creative North Star: "The Card Index Drawer"**

The system borrows a drawer's *structure*, not its props. Clients sit as index
cards in one open drawer: tabbed dividers become the Ledger views, thin rules
separate each card, stamped labels become badges, and a card's face is a photo
or a monogram. Nothing is torn, textured or faux-aged — the drawer is a
crisp, trustworthy web surface that happens to be organized the way a
shopkeeper already files paper.

Warm paper and soft carbon ink carry the page. One highlighter (sunflower)
does the marking: the active tab, the row you are on, the lower half of a page
title, the focus ring. The rest is quiet, so a phone in the field can show a
dozen clients without decoration competing with the address you need.

The phone is the working tool, the desktop is the filing desk. Touch gets
physical feedback — pills press in, confirmations ring out; a mouse gets a
near-flat surface that shifts colour and lifts a single pixel at most.

**Key Characteristics:**
- One drawer, one accent: each palette tints the accent and highlighter only.
- Serif names, sans everything else, Thai first-class in both.
- Hairline rules and 8–22px corners; pills reserved for actions and badges.
- Depth is a dial (`--elev` 0–2), not a fixed style: cards lift off paper.
- Phone-tactile, desktop-flat; motion only on state change or confirmation.

## Colors

A warm paper ground, near-black ink, one highlighter, and a single accent that
the user chooses; status colour appears only inside badges and inline notes.

### Primary

One accent is active at a time. The palette name is the user-facing vocabulary
(Settings → พาเลต), and only `--acc`, `--acc-soft`, `--acc-text` and the
highlighter change with it.

- **Ink** (#141413): the default palette. Solid buttons, toggles, selected
  chips, slider fill — black laqueur on paper.
- **Matcha Leaf** (#2f6b4a): leaf green accent for the matcha palette.
- **Soda Sky** (#2459b8): clean blue accent for the soda palette.
- **Sakura Petal** (#b8436b): warm pink accent for the sakura palette.
- In dark theme the accent inverts to a light tint (Ink becomes #f3f2ed) and
  the filled text flips to near-black, so solid pills stay legible.

### Secondary

- **Sunflower** (#e9a800): the highlighter. Active navigation, row hover,
  focus rings, the `.mark` stroke under page titles, the selected-view dot,
  chip counts. Never a large fill.
- **Sunflower Wash** (#fcefc2): the 3px focus glow and the marker band itself.
- **Sunflower Deep** (#8a5a00): highlighter text on wash (summary counts,
  active nav counters).

### Neutral

- **Paper** (#f7f6f2): page ground in light theme; a near-black warm paper
  (#121211) in dark.
- **Card White** (#ffffff / #1a1a18): list cards, sheets, inputs.
- **Chalk Wash** (#fbfaf7): the top stop of every raised pill and chip.
- **Well** (#f1efea): segmented-control trough, skeletons, monogram tiles,
  pressed states.
- **Rule** (#e8e6e0) and **Rule Strong** (#d9d6ce): hairline dividers and the
  heavier border on inputs and outline buttons.
- **Soft Carbon** (#141413): headings and primary text; **Graphite**
  (#4f4d48) secondary; **Faint Ink** (#8a8882) metadata; **Ghost Ink**
  (#b7b4ad) placeholders and counts.

### Status

- **OK Green** (#2f7d4f) — "วางบิล" and success toasts.
- **Bill Amber** (#a76a00) and **Sun Yellow** (#f2b705) — note markers,
  warnings.
- **Link Blue** (#2b62c4) — "บัตรเครดิต" credit badge.
- **Delete Red** (#c2412d) — destructive actions and their badges.

### Named Rules

**The Accent-Only Palette Rule.** A palette changes the accent and the
highlighter, nothing else. Paper, card, ink and rules stay warm neutral in
every palette, because staff recognize the page more than the tint.

**The One Highlighter Rule.** Sunflower marks; it does not paint. At most one
marker per row and one per header, never a full-width sunflower surface.

**The Warm Neutral Rule.** Greys lean warm. No blue-grey neutrals, no cool
white cards, no pure `#000` text.

## Typography

**Display Font:** Instrument Serif (with Noto Serif Thai, Georgia)
**Body Font:** Inter (with Noto Sans Thai, system sans)
**Label/Mono Font:** System monospace for record ids, coordinates, tokens

**Character:** An editorial serif names things — pages, shops, record titles,
monograms — while a neutral sans does the reading. Thai is not a fallback
afterthought: Noto Sans Thai carries the body at the same optical size, and
Thai marks get 1.55 leading.

### Hierarchy

- **Display** (400, clamp(34px, 4.6vw, 52px), 1.15): the design-token specimen
  page and the largest single statement; never a list title.
- **Headline** (400, 30px, 1.1): page titles in `PageHeader` — serif, with the
  highlighter band under the lower half only.
- **Title** (400, 22px, 1.15): section and empty-state headings; record sheet
  title uses the 30px headline step.
- **Body** (400, 14.5px, 1.55): rows, fields, notes and captions.
- **Body Secondary** (400, 13px, 1.5): row subtitles, field hints, compact
  text.
- **Action** (500, 13px, 1): button labels, sentence-case Thai, never
  uppercased.
- **Label** (500, 12px, 1.2): chips, view tabs, nav counters.
- **Micro** (500, 11px): badges, footer metadata, keyboard hints.
- **Mono** (400, 12px): record ids, lat/lng, plus codes, token values, kbd.

The body font stack is user-swappable (มาตรฐาน, หนังสือ, โมจิ-สไตล์, มาลี,
ธรรมดา) through `--font-body`; the serif stays Instrument Serif for names.

### Named Rules

**The Serif-For-Names Rule.** Serif is for identities and page names. Body,
labels, buttons and tables stay sans; a serif paragraph is a mistake.

**The Thai-Leading Rule.** Never set Thai body below 1.5 line-height. Marks
above and below the baseline need the room; 1.55 is the house value.

## Layout

A fixed 216px rail on desktop and a 60px bottom tab bar below 960px. The
content column caps at 1040px (720px on Settings), with `clamp(16px, 4vw, 40px)`
side padding and a 64px sticky top bar holding the search field.

The Ledger is one card containing hairline-separated rows, each at least 72px
tall with a 44px photo/monogram, a name column, a flag column, a note slot and
a 34px copy button. Below 760px the flags column is dropped and the row keeps
photo, name, note and copy. View tabs sit in a segmented trough above the list;
on phones the trough goes full width and each tab flexes.

Records and editors open as a right-side 560px sheet on desktop and a
full-width bottom sheet below 640px, with the footer pinned above the safe
area. Page transitions are a 6px rise over 360ms; nothing scrolls horizontally.

Density is comfortable but never airy: 8–12px inside rows, 16–24px between
groups, and a card that starts immediately under the summary line so the first
screen shows real clients.

## Elevation & Depth

Layered paper: cards are physical cards resting on paper, so they carry a soft
structural shadow; sheets and dialogs float clearly above; buttons and chips
are pressed objects with inset highlights rather than floating surfaces.

Every shadow multiplies by `--elev` (0–2), driven by Settings → ความลึก
(แบน · บาง · ปกติ · นุ่ม · ลอย, default 2 → 1.0). At 0 the system is flat and
still reads through rules and fills — that is a valid state, not a broken one.

### Shadow Vocabulary

- **Card** (`0 1px 2px rgb(20 18 12 / .05), 0 5px 16px -5px rgb(20 18 12 / .14)`
  at elev 1): lists, settings groups, gallery cells.
- **Raised pill** (`inset 0 -1px 0 rgb(20 18 12 / .05), 0 1px 1px rgb(20 18 12 / .05), 0 2px 5px -1px rgb(20 18 12 / .09)`):
  outline buttons, chips, outline top-bar pill, active nav row.
- **Solid pill** (`inset 0 1px 0 rgb(255 255 255 / .18), inset 0 -2px 0 rgb(0 0 0 / .24), 0 1px 2px rgb(20 18 12 / .22), 0 4px 10px -3px rgb(20 18 12 / .32)`):
  glossy dark action buttons, FAB, solid top-bar pill.
- **Sheet** (`0 2px 6px rgb(20 18 12 / .05), 0 24px 60px -18px rgb(20 18 12 / .22)`):
  record and editor sheets, toasts.
- **Press** (`inset 0 2px 5px rgb(0 0 0 / .28)`): the moment a pill is held.

### Named Rules

**The Elevation Dial Rule.** No hard-coded shadow may ignore `--elev`. If a
surface should not respond to the setting, use a border instead.

**The Press-Not-Float Rule.** Small controls get inset press, not outer glow.
Only cards, sheets and the toast cast an outward shadow.

## Shapes

Rectangles with gently curved corners, and pills for anything you press. The
corner ladder is 6 / 8 / 12 / 16 / 22px, scaled live by `--r-scale`
(0.4–1.6 from Settings → ขอบโค้ง); 999px is reserved for buttons, chips,
badges, toggles, segmented controls, search and the FAB. A 1px hairline is the
default separator; 2px borders never appear.

Photos and monograms are 8px rounded squares (44px in rows, 88px in a record).
Sheets are the one large rounded surface: 16px on the top corners when they
become bottom sheets, square-edged when docked to the right. Nothing is
clipped at an angle, and nothing has a cut or notched corner.

**The Pill-Means-Action Rule.** If it is interactive and small, it is a pill.
If it holds content, it is a rounded rectangle. A pill around static content
or a square button breaks the language.

## Components

Pills you can press, cards you can scan, fields that glow sunflower on focus.
On a phone the press is visible (scale .97, inset shadow, optional burst); under
a mouse the change is quieter — a one-pixel lift and a border or fill shift.

### Buttons

- **Shape:** full pill (999px), 38px tall (32px small), 16px side padding.
- **Primary (solid):** glossy accent fill with a top-light gloss gradient and
  inset bottom shade, accent-ink text, 4-tier shadow. On hover the fill
  lightens 10% toward paper and the shadow spreads; on press the outer shadow
  becomes an inset press.
- **Secondary (outline):** chalk-wash gradient face, carbon text, 1px
  rule-strong border, raised-pill shadow; hover shifts the border to ghost ink.
- **Soft:** accent-soft fill with accent text, subtle top highlight.
- **Ghost:** text only; hover fills the well; used for "กลับตั้งค่า".
- **Danger:** the solid recipe with delete red and a white sheen.
- **Hover / Focus:** hover lift only under `@media (hover: hover)`; focus is a
  2px accent outline with 2px offset everywhere.
- **Gloss shine:** solid and danger pills sweep a 110° sheen across on hover
  (`--sheen`), never on touch.

### Chips

- **Style:** 32px pill, chalk-wash face, 1px rule border, raised shadow,
  12px label plus an optional 11px count in faint ink.
- **State:** selected swaps to the solid accent recipe with accent-ink text;
  counts drop to 70% of the ink. Chips filter, they never toggle a setting.

### Cards / Containers

- **Corner Style:** 16px (`--r-lg`), scaled by the radius dial.
- **Background:** card white on paper; settings groups and lists use the same.
- **Shadow Strategy:** the Card shadow at the current `--elev`; a card never
  has both a heavy border and a heavy shadow.
- **Border:** 1px rule when it groups rows; none when it is purely a surface.
- **Internal Padding:** rows 12px 20px; group rows 10px 16px; record content
  22px 24px.

### Inputs / Fields

- **Style:** 42px tall, card-white fill, 1px rule-strong border, 8px radius,
  14.5px body text, ghost-ink placeholder.
- **Focus:** border turns sunflower and a 3px sunflower-wash ring appears;
  the search field does the same on `:focus-within`.
- **Search:** a 42px pill with an inset sunken shadow, leading icon, hint kbd
  that hides on focus and on phones.
- **Slider:** 4px track filled with accent up to the thumb, 18px chalk-wash
  thumb with a sunflower ring; thumb scales 1.15 while dragged.
- **Toggle:** 40×24px pill, rule-strong trough, 18px gradient knob that springs
  on `--ease-spring`; on-state fills with accent.

### Navigation

- **Desktop rail:** 216px, surface at 70% over paper, 1px right rule, pixel
  sunflower mark at the top, links at the bottom (34px, 8px radius). Active
  link gets the raised face recipe, a hairline ring and a sunflower icon and
  count pill. Label "DATA Ledger" in 11px ghost ink.
- **Top bar:** 64px sticky, paper at 88% with 10px blur and saturation 1.4;
  wordmark in 26px serif, centered search pill, actions on the right.
- **Mobile tab bar (≤960px):** 60px, surface at 92% with 12px blur, four
  space-around targets, 26px icons in a pill that fills sunflower-wash when
  active, 10.5px labels.
- **Page header:** 30px serif title with the sunflower band behind its lower
  half; actions on the right.

### Signature Components

- **Client row:** the index card. 44px photo (96px R2 thumbnail, full photo
  fallback, then a name-hued monogram), shop name, customer names and branch on
  a second line, status badges, note marker, copy button. Hover tints the row
  with 32% sunflower-wash and an inset 3px sunflower edge; the copy button
  emits a confirmation burst.
- **Monogram:** a 8px-rounded square with a hue derived from the name
  (`hsl(h 45% 92%)` on `hsl(h 35% 32%)`), serif initial; dark theme drops to
  22%/78%. It is the fallback identity, never decoration.
- **Sheet:** 560px right panel with 1px left rule and the Sheet shadow; the
  header bar is 56px with a mono record crumb; the footer is chalk wash with a
  top rule and safe-area padding. Below 640px it rises as a bottom sheet with
  16px top corners.
- **Toast:** 40px ink pill, paper text, 22px status disc, springs in over
  360ms, sits above the tab bar.
- **Burst:** confirmation feedback on copy/save/add — a 1.5px ring plus rays in
  the action's status colour, 460–500ms, clipped to the layer, and removed
  entirely when the effects setting is off or `prefers-reduced-motion` is set.
- **Highlighter title:** the marker band is a linear gradient from 58% to 92%
  of the title's height, cloned per line, never a solid underline.

## Do's and Don'ts

### Do:

- **Do** keep one accent per screen; let the chosen palette own solid fills,
  toggles and selected chips.
- **Do** mark with sunflower only: active tab, row hover edge, title band,
  focus ring.
- **Do** use 1px rules for separation and 8–16px corners for anything holding
  content.
- **Do** give every shadow a `--elev` multiplier and every radius `--r-scale`.
- **Do** use tabular numerals (`font-variant-numeric: tabular-nums`) for counts,
  coordinates and dates.
- **Do** let touch press in (scale .97–.94, inset shadow) and confirm with a
  burst, and keep mouse hover to a 1px lift and a fill shift.
- **Do** fall back to a name-hued monogram when a photo is missing; never show
  a broken image box.

### Don't:

- **Don't** add paper grain, torn edges, faux stamps or drop-cap props; the
  drawer is structural, not skeuomorphic.
- **Don't** use sunflower as a large background fill or as button fill.
- **Don't** introduce cool grey neutrals, neon gradients, or pure black text.
- **Don't** animate continuously or decorate with motion; the only loops are
  the loading shimmer and the sync dot, both functional.
- **Don't** put a pill around static content or square off an action button.
- **Don't** hard-code hex values inside components when a token exists.
- **Don't** set Thai body text tighter than 1.5 line-height or uppercase Thai
  labels.
