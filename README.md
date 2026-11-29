# DATA Ledger

สมุดทะเบียนลูกค้า [data.mcky.space](https://data.mcky.space) — UI แบบ Svelte 4 + Vite 5 พร้อม Cloudflare Worker API (Elysia + D1 + R2) ใน `api/`

## รัน

```bash
npm install
npm run dev     # http://localhost:5173 (/api proxy ไป worker จริง)
npm run build   # ผลลัพธ์อยู่ใน dist/
```

ฝั่ง API:

```bash
cd api
npm install
npm run dev        # wrangler dev (ใช้ D1/R2 จาก wrangler.toml)
npm run typecheck  # tsc --noEmit
npm run deploy     # wrangler deploy — เปลี่ยน production ทันที
```

Deploy หน้า UI เกิดอัตโนมัติบน `main` ผ่าน `.github/workflows/deploy.yml`; deploy worker ทำด้วยมือผ่าน workflow `Deploy API Worker` (workflow_dispatch) เพื่อกันความผิดพลาดขึ้น production

## โครงสร้าง

```
src/
  lib/auth.js        Clerk session (เข้าสู่ระบบผ่าน me.mcky.space), getToken()
  lib/data.js        โหลดข้อมูลลูกค้าจาก /api/clients (มี cache/ETag)
  lib/write.js       บันทึก/ลบ/กู้คืนลูกค้า, เรียก /api/clients/trash
  lib/tokens.css     design tokens — 4 พาสเทล (mochi/matcha/soda/sakura) × light/dark
  lib/settings.js    elevation / ขอบโค้ง / ฟอนต์ / พื้นกระดาษ (localStorage)
  lib/theme.js       palette + theme stores
  components/        UI primitives (Button, Chip, Slider, ClientRow, CommandPalette, …)
  views/             Ledger, Settings, Trash และหน้าอื่น ๆ
api/
  src/index.ts       Elysia worker: routes, auth, D1 schema, maintenance
  wrangler.toml      binding ของ D1 (ezzylist-db) และ R2 (ezzylist)
```

`old/` คือโปรเจกต์เวอร์ชันเก่า (มี vitest อยู่) เก็บไว้เพื่ออ้างอิง ไม่ได้อยู่ใน build/CI ปัจจุบัน

## ฟอนต์

- ค่าเริ่มต้น: **Itim** (สไตล์ใกล้เคียงโมจิ, Google Fonts)
- ฟอนต์โมจิจริง (Crafty Font · all rights reserved) ใส่เองได้:
  ดาวน์โหลดอย่างถูกต้อง → วางที่ `public/fonts/Moji-Regular.ttf`
  → เปิดแอป → ตั้งค่า → ฟอนต์ → เลือก "โมจิ"

## หมายเหตุ

- ไม่มี gradient — โทนพาสเทลล้วน
- ทุกการยืนยันมี impact burst (การ์ตูน) — ปิดได้ผ่าน prefers-reduced-motion
- ค่าธีม/ตั้งค่าทั้งหมดเก็บใน localStorage (`mochi.theme`, `mochi.settings.v1`)
- ซอฟต์แวร์ลบลูกค้าอยู่ในถังขยะ 30 วัน; maintenance ล้างรายการหมดอายุ/audit log เก่าวันละครั้ง
