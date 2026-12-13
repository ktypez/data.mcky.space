# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two to five people at one shop: the owner and the staff who answer customers
and prepare orders. Everyone signs in through the shared portal
(`me.mcky.space`, Clerk-compatible); any valid session has full admin rights,
so there are no roles, no read-only accounts, and no per-user views.

## Product Purpose

`data.mcky.space` is a private, Thai-language customer book — สมุดทะเบียนลูกค้า.
It holds each customer's names/aliases, shop name, branch, address, map pin, up
to two photos, payment badge and notes. Success is a staff member finding the
right customer in seconds on a phone and getting their details into a LINE chat
without retyping them.

## Positioning

One shop's real client book that is fast to look up on a phone, and whose
canonical copy text is produced by both the UI and the API
(`GET /api/clients/clip`, shared `clientClip` formatter), so the same wording
reaches LINE and automation without drifting between tools.

## Operating Context

- Primary screens: Ledger (search + views), record sheet (details + Leaflet map
  pin), editor (fields + photo upload), Trash (30-day restore), Settings
  (appearance), Design tokens.
- Used on a phone in the field or on a small shop-counter screen, one-handed,
  sometimes on a weak mobile connection.
- Copied client text is pasted into LINE chats.
- Automation outside the web app reads the API (which automation is not
  documented).
- Offline-first client catalog: IndexedDB snapshot, ETag revalidation, service
  worker; known data renders before the network answers.
- Deploys: web auto-deploys to Cloudflare Pages from `main`; the API worker is
  deployed manually.

## Capabilities and Constraints

- Client fields: `name[]` and `shopName[]` (aliases), branch, address, lat/lng,
  up to 2 images, payment badge (`penpay` / `credit` / cash), notes.
- Search by customer name, shop name and branch; views for recent, name and
  filtered sets.
- Soft delete with a 30-day trash window; every write carries an idempotency key.
- Single-business data model: no tenant isolation and no per-user permissions.
- Appearance is user-configurable and persisted per browser: 4 pastel palettes
  (mochi, matcha, soda, sakura) × light/dark, plus font, card elevation, corner
  radius, paper backdrop and button effects.
- Interface copy is Thai-only.
- Nothing yet defines audit history, import/export, or per-staff attribution.

## Brand Commitments

- Name and address: **DATA Ledger** / สมุดทะเบียนลูกค้า at `data.mcky.space`,
  part of the mcky.space family and sharing its sign-in.
- Thai-only interface language.
- The four-palette appearance customizer is a product feature to keep.
- The current mochi/paper visual style is **not** a binding constraint; it is
  the incumbent look and may be replaced.

## Evidence on Hand

- Real customer records and customer-supplied photos in production: private PII.
  Future work must not fabricate clients, testimonials, benchmarks or usage
  numbers, and must not expose real data in demos or screenshots.
- No marketing copy, logo files or brand assets exist in the repo.
- `README.md` references cofounder.co/how-to/start as a historical design
  reference, not a commitment.

## Product Principles

1. Look-up speed wins: finding a customer and copying their details outranks
   every other screen on a phone.
2. One record, many surfaces: the UI, clipboard and API must emit the same text.
3. Thai-first language and Thai shop vocabulary; don't import English-first
   patterns that rename what staff already say.
4. Private by default: real customer PII for one business, with no sharing,
   demo or public-profile affordances.
5. Render known data immediately; never make a flaky connection look like an
   empty ledger.

## Accessibility & Inclusion

No product-specific accessibility standard has been agreed. Phone use in the
field implies large tap targets and legible text, but treat that as a working
assumption, not a confirmed requirement.
