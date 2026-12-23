# DATA Ledger

สมุดทะเบียนลูกค้า [data.mcky.space](https://data.mcky.space) — monorepo (npm workspaces)

| แพ็กเกจ | อะไร | Deploy |
| --- | --- | --- |
| `web/` | SPA — **Svelte 5 (runes) + Vite 8 + TypeScript** | Cloudflare Pages (`data-mcky-space`) อัตโนมัติบน `main` |
| `api/` | Worker — **Elysia + Drizzle บน D1 + R2** | Cloudflare Workers (`data-api`) กดเองผ่าน workflow |
| `packages/shared/` | ชนิดข้อมูล (`ClientRow`, `TrashRow`, …) และ helper ร่วม (`clientClip`, `thumbUrl`, `toNameArray`) | — |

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
  components/              primitives (Button, Chip, Dialog, …) + RecordSheet, EditorSheet, MapPicker
  lib/router.svelte.ts     path จริง /, /trash, /settings, /tokens, /c/<id>, /edit/<id>, /add
  lib/clients.svelte.ts    แคตตาล็อก: IndexedDB snapshot → revalidate ด้วย ETag (304) → sync เมื่อกลับมาที่แท็บ
  lib/oidc-client.ts       Portal OIDC (Authorization Code + PKCE) กับ me.mcky.space
  lib/auth.svelte.ts       สถานะเซสชัน + getToken() (DEV ใช้ VITE_DEV_ADMIN_TOKEN)
  lib/api.ts               fetch layer, timeout, Idempotency-Key, API_BASE
  lib/write.ts             บันทึก / อัปโหลดรูป / ลบ / ถังขยะ (idempotency key ทุกการเขียน)
  lib/prefs.svelte.ts      พาเลต · โหมด · ความลึก · ขอบโค้ง · ฟอนต์ · พื้นหลัง · เอฟเฟกต์
  lib/layers.ts            Esc ปิดชั้นบนสุด, focus trap, คืน focus
  app.css                  design tokens (4 พาเลต × สว่าง/มืด)
  public/sw.js             service worker: network-first สำหรับหน้า, cache-first สำหรับ /assets/*
```

- ดีไซน์อ้างอิง [cofounder.co/how-to/start](https://cofounder.co/how-to/start): กระดาษโทนอุ่น เส้นบาง หัวข้อ serif ปุ่ม pill ภาพ pixel-art; รายละเอียดระบบออกแบบอยู่ใน `web/PRODUCT.md` และ `web/DESIGN.md`
- ลิงก์เก่า `?view=trash|settings|tokens` และ `?c=<id>` ถูกแปลงเป็น path ใหม่อัตโนมัติ (`/c/<id>` ยังใช้ได้)
- Cloudflare Pages เสิร์ฟ `index.html` ให้ทุก path (ไม่มี `404.html` = โหมด SPA)
- ค่าตั้งค่า: `mochi.palette`, `mochi.theme` (คงเดิม) และ `ledger.settings.v2`
- คีย์ลัด: `/` หรือ `⌘K`/`Ctrl+K` ไปที่ช่องค้นหาบน top bar · `Esc` ปิด · `Ctrl/⌘+Enter` บันทึก · ถังขยะ `↑ ↓ ↵ Delete`

## API (`api/`)

```
src/index.ts             Elysia app: routes, auth hooks, CORS, OpenAPI (/docs)
src/services/            clients · trash · photos · maintenance · edge-cache
src/lib/                 auth (Portal OIDC JWT + legacy Clerk), normalize, idempotency, rate-limit, revision ETag, http-cache, audit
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

- **สิทธิ์:** ทุก endpoint ยกเว้น `/api/ping` และ `/api/auth` ต้องส่ง `Authorization: Bearer <token>` จากเซสชัน Portal `me.mcky.space` (หรือ legacy Clerk ขณะรอเซสชันเก่าหมดอายุ) ทั้งอ่านและเขียน — เซสชันที่ถูกต้องทุกตัวมีสิทธิ์ admin เท่ากัน ไม่มีบทบาทแยก; ไม่มี token → `401`
- `GET /api/clients/clip?name=<ชื่อ>` — ข้อความคลิปบอร์ด (`text/plain`) แบบเดียวกับปุ่มคัดลอกบนเว็บ ค้นจากชื่อลูกค้า/ชื่อร้าน/สาขา เลือกรายการที่อัปเดตล่าสุด (ใช้ `clientClip` ร่วมกับเว็บผ่าน `@ledger/shared`); ไม่พบ → `404`
- อ่านข้อมูล: revision ETag + `private, no-cache, must-revalidate` → โหลดซ้ำได้ 304 โดยไม่ถูก CDN/shared cache เก็บ; ถังขยะเก็บ 30 วัน; maintenance รายวัน (cron `17 20 * * *`) ล้างรายการหมดอายุและ audit log เก่า
- CORS อนุญาตเฉพาะ `https://data.mcky.space` และ Pages preview ของโปรเจคนี้
- ในเครื่อง: `DEV_ADMIN_TOKEN` ใน `api/.dev.vars` (gitignored) ใช้เป็น bearer token ได้เฉพาะ localhost

Deploy เว็บเกิดอัตโนมัติบน `main` (`.github/workflows/deploy.yml`); deploy worker ทำด้วยมือผ่าน workflow **Deploy API Worker** (มีตัวเลือก apply D1 migrations)

`old/` เก็บไว้อ้างอิงเท่านั้น ไม่อยู่ใน build/CI
