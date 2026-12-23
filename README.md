# DATA Ledger

สมุดทะเบียนลูกค้า [data.mcky.space](https://data.mcky.space) — monorepo (npm workspaces)

| แพ็กเกจ | อะไร | Deploy |
| --- | --- | --- |
| `web/` | SPA — **Svelte 5 (runes) + Vite 8 + TypeScript** | Cloudflare Pages (`data-mcky-space`) อัตโนมัติบน `main` |
| `api/` | Worker — **Elysia + Drizzle บน D1 + R2** | Cloudflare Workers (`data-api`) กดเองผ่าน workflow |
| `packages/shared/` | ชนิดข้อมูล (`ClientRow`, `TrashRow`, …) และค่าคงที่ที่ทั้งสองฝั่งใช้ร่วมกัน | — |

## เริ่มใช้งาน

```bash
npm install          # ติดตั้งทุก workspace ด้วย lockfile เดียว
npm run dev:local    # D1/R2 จำลองในเครื่อง + worker :8787 + เว็บ :5173 (ล็อกอินเป็นแอดมินจำลอง)
npm run dev:local -- --reset   # ล้างฐานข้อมูลในเครื่องแล้วใส่ข้อมูลตัวอย่างใหม่
```

หรือแยกรัน:

```bash
npm run dev          # เว็บ :5173 — /api proxy ไป worker จริง (ข้อมูลจริง)
npm run dev:api      # worker :8787 (รัน `npm run db:local -w api` ครั้งแรก)
API_PROXY=http://localhost:8787 npm run dev   # เว็บชี้ไป worker ในเครื่อง
```

ตรวจทั้งหมดก่อน push (เหมือน CI):

```bash
npm run ci           # svelte-check + tsc → vitest (api + web) → vite build
```

## เว็บ (`web/`)

```
src/
  App.svelte               shell: rail / top bar (ช่องค้นหา) / tab bar, หน้า, sheet
  pages/                   Ledger · Trash · Settings · Tokens · NotFound
  components/              primitives (Button, Chip, Sheet, Dialog, …) + RecordSheet, EditorSheet, MapPicker
  lib/router.svelte.ts     path จริง /, /trash, /settings, /tokens — sheet เป็น query (?c=, ?edit=, ?new=1)
  lib/clients.svelte.ts    แคตตาล็อก: IndexedDB snapshot → revalidate ด้วย ETag (304) → sync เมื่อกลับมาที่แท็บ
  lib/auth.svelte.ts       Portal OIDC session (me.mcky.space)
  lib/write.ts             บันทึก / อัปโหลดรูป / ลบ / ถังขยะ (idempotency key ทุกการเขียน)
  lib/prefs.svelte.ts      พาเลต · โหมด · ความลึก · ขอบโค้ง · ฟอนต์ · พื้นกระดาษ · เอฟเฟกต์ · แบนเนอร์
  lib/layers.ts            Esc ปิดชั้นบนสุด, focus trap, คืน focus
  app.css                  design tokens (4 พาเลต × สว่าง/มืด)
public/sw.js               service worker: network-first สำหรับหน้า, cache-first สำหรับ /assets/*
```

- ดีไซน์อ้างอิง [cofounder.co/how-to/start](https://cofounder.co/how-to/start): กระดาษโทนอุ่น เส้นบาง หัวข้อ serif ปุ่ม pill ภาพ pixel-art
- ลิงก์เก่า `?view=trash|settings|tokens` ถูกแปลงเป็น path ใหม่อัตโนมัติ; ลิงก์ระเบียน `/?c=<id>` ใช้ได้เหมือนเดิม
- Cloudflare Pages เสิร์ฟ `index.html` ให้ทุก path (ไม่มี `404.html` = โหมด SPA)
- ค่าตั้งค่า: `mochi.palette`, `mochi.theme` (คงเดิม) และ `ledger.settings.v2`
- คีย์ลัด: `/` หรือ `⌘K`/`Ctrl+K` ไปที่ช่องค้นหาบน top bar · `Esc` ปิด · `Ctrl/⌘+Enter` บันทึก · ถังขยะ `↑ ↓ ↵ Delete`

## API (`api/`)

```
src/index.ts             Elysia app: routes, auth hooks, CORS, OpenAPI (/docs)
src/services/            clients · trash · photos · maintenance · edge-cache
src/lib/                 auth (Portal OIDC JWT), normalize, idempotency, rate-limit, revision ETag, http-cache, audit
src/db/                  Drizzle schema + client
migrations/              D1 migrations (0000_baseline = schema production, IF NOT EXISTS ทั้งหมด)
scripts/seed.sql         ข้อมูลตัวอย่างสำหรับ D1 ในเครื่องเท่านั้น
test/                    vitest
```

```bash
npm run typecheck -w api
npm test -w api
npm run deploy -w api    # wrangler deploy — เปลี่ยน production ทันที
```

- ทุก endpoint เดิมยังอยู่และตอบรูปแบบเดิม (`/api/clients`, `/list`, `/map`, `/count`, `/search`, `/:id`, `/trash`, `/api/photo-request`, `/api/profile/theme`, `/api/audit`, `/api/auth`, `/api/ping`)
- **สิทธิ์:** ทุก endpoint อ่านข้อมูล (`/api/clients`, `/list`, `/map`, `/count`, `/search`, `/clip`, `/:id`, `/api/ping`) เปิดอ่านได้โดยไม่ต้องล็อกอิน แต่ **`notes` (มักมีเบอร์โทร) ส่งให้เฉพาะ admin** ที่ส่ง `Authorization: Bearer <token>` จากเซสชัน Portal `me.mcky.space` (verify `iss=https://me.mcky.space` + JWKS, `aud=data|work`); คนทั่วไปได้ `notes: null` และ `/api/clients/:id?raw=true` คืน `401` — ทุก endpoint ที่เขียน/ลบ/ถังขยะ/รูป/theme/audit ต้องมี token เซสชันที่ถูกต้องทุกตัวมีสิทธิ์ admin เท่ากัน ไม่มีบทบาทแยก
- `GET /api/clients/clip?name=<ชื่อ>` — ข้อความคลิปบอร์ด (`text/plain`) แบบเดียวกับปุ่มคัดลอกบนเว็บ ค้นจากชื่อลูกค้า/ชื่อร้าน/สาขา เลือกรายการที่อัปเดตล่าสุด (ใช้ `clientClip` ร่วมกับเว็บผ่าน `@ledger/shared`); ไม่พบ → `404`
- อ่านข้อมูล: revision ETag + `no-cache` → โหลดซ้ำได้ 304; ถังขยะเก็บ 30 วัน; maintenance รายวัน (cron `17 20 * * *`) ล้างรายการหมดอายุและ audit log เก่า
- ในเครื่อง: `DEV_ADMIN_TOKEN` ใน `api/.dev.vars` (gitignored) ใช้เป็น bearer token ได้เฉพาะ localhost

Deploy เว็บเกิดอัตโนมัติบน `main` (`.github/workflows/deploy.yml`); deploy worker ทำด้วยมือผ่าน workflow **Deploy API Worker** (มีตัวเลือก apply D1 migrations)

`old/` เก็บไว้อ้างอิงเท่านั้น ไม่อยู่ใน build/CI

## Architecture

ดูไดอาแกรมและคำอธิบายการทำงานฉบับเต็มได้ที่ [docs/architecture.md](docs/architecture.md)

```mermaid
flowchart LR
  W["DATA Web<br/>MckySso kit (PKCE)"] -->|"GET /api/oidc/authorize<br/>code → token"| P["PORTAL<br/>me.mcky.space OIDC<br/>D1: mcky-identity"]
  W -->|"Bearer JWT"| A["DATA API Worker<br/>data-api · jose JWKS<br/>iss=me.mcky.space"]
  A -.->|"fetch JWKS"| P
  A --> DB[("D1: ezzylist-db + R2<br/>ข้อมูลลูกค้า / รูป / audit")]
```

- **Clerk retired:** ไม่มี Clerk SDK หรือ issuer เก่าใน API/Web แล้ว
- **แยก storage:** Portal เขียนเฉพาะ Auth DB (`mcky-identity`); DATA LEDGER เขียนเฉพาะ `ezzylist-db` + R2
- **Shared contract:** เฉพาะ immutable `sub` (`user_...`) และ issuer `https://me.mcky.space`
