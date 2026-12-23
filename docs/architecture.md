# DATA LEDGER — Architecture & Flow Diagrams

เอกสารอธิบายการทำงานของ repo `data-ledger` (สมุดทะเบียนลูกค้า `data.mcky.space`) และความเชื่อมโยงกับ Portal (MCKY Identity) — ไดอาแกรมแบบ **Mermaid** (GitHub render ได้โดยตรง)

> คำเรียกภาพ: **Architecture Diagram** / **C4 Container Diagram**; ลำดับขั้นตอนเรียกว่า **Sequence Diagram**

---

## 1. ภาพรวม Container Diagram

```mermaid
flowchart LR
  U["ผู้ใช้ / Admin"] --> W

  subgraph Browser
    W["DATA Web (web/)<br/>Svelte 5 + Vite 8<br/>oidc-client.ts (PKCE S256)<br/>IndexedDB snapshot + ETag"]
  end

  subgraph CF["Cloudflare"]
    P["PORTAL (me.mcky.space)<br/>OIDC · JWKS · D1 mcky-identity"]
    A["DATA API Worker (api/)<br/>Elysia + Drizzle<br/>jose jwtVerify JWKS"]
    DB[("D1: ezzylist-db")]
    R2[("R2: ezzylist (รูป)")]
  end

  W -->|"GET /?authorize=... → code → token"| P
  W -->|"Bearer access_token<br/>iss=me.mcky.space, aud=data|work"| A
  A -.->|"GET /.well-known/jwks.json"| P
  A --> DB
  A --> R2
```

---

## 2. ลำดับ Login → อ่าน/เขียนข้อมูล (Sequence Diagram)

```mermaid
sequenceDiagram
  autonumber
  actor Admin
  participant Web as DATA Web
  participant Portal as Portal (me.mcky.space)
  participant Api as DATA API Worker
  participant Db as ezzylist-db + R2

  Admin->>Web: เปิด data.mcky.space
  Web->>Portal: GET /?authorize=/api/oidc/authorize?client_id=data&code_challenge=...
  Portal->>Portal: ตรวจ cookie (Auth DB)
  Portal-->>Web: 302 → code
  Web->>Portal: POST /api/oidc/token (code + code_verifier)
  Portal-->>Web: access_token (ES256, 15m, sub=user_...) + refresh_token
  Web->>Api: GET /api/clients (Bearer token สำหรับ admin)
  Api->>Portal: GET /.well-known/jwks.json
  Api->>Api: jwtVerify(iss=me.mcky.space, aud=data|work)
  alt token ถูกต้อง
    Api->>Db: query clients / notes / write (idempotency key)
    Api-->>Web: 200 (ETag / 304 เมื่อไม่เปลี่ยน)
  else ไม่มี token หรือไม่ผ่าน
    Api-->>Web: notes:null สำหรับ read / 401 สำหรับ write
  end
```

---

## 3. ชั้น Components ภายใน `data-ledger`

```mermaid
flowchart TB
  subgraph Web["web/"]
    ROUTER["lib/router.svelte.ts"]
    CATALOG["lib/clients.svelte.ts<br/>IndexedDB + ETag"]
    AUTH["lib/auth.svelte.ts<br/>MckyOidc"]
    WRITE["lib/write.ts<br/>idempotency key"]
    UI["App.svelte · pages/* · components/*"]
  end
  subgraph Api["api/"]
    INDEX["src/index.ts<br/>Elysia routes + auth hook"]
    LIB["src/lib/auth.ts<br/>TRUSTED_ISSUERS = me.mcky.space"]
    SVC["src/services/*<br/>clients · trash · photos · maintenance"]
    DBL["src/db/* · Drizzle schema"]
  end
  UI --> ROUTER
  UI --> CATALOG --> AUTH
  UI --> WRITE --> INDEX --> LIB --> SVC --> DBL --> STORE[("ezzylist-db + R2")]
```

---

## 4. จุดออกแบบสำคัญ

| เรื่อง | รายละเอียด |
| --- | --- |
| **Auth** | Trust **เฉพาะ** `iss=https://me.mcky.space` ด้วย JWKS (`api/src/lib/auth.ts`); ไม่มี Clerk fallback |
| **สิทธิ์** | ทุก endpoint อ่านเปิดได้ แต่ `notes` (เบอร์โทร) และทุกการเขียน/ลบ/ถังขยะ/รูป/theme/audit ต้องมี token ที่ผ่าน verify |
| **แยก storage** | Portal เขียนเฉพาะ Auth DB (D1 `mcky-identity`); DATA เขียนเฉพาะ `ezzylist-db` + R2 |
| **Shared contract** | เฉพาะ immutable `sub` (`user_...`) และ issuer `https://me.mcky.space` |
| **Deploy** | Web auto deploy ผ่าน `.github/workflows/deploy.yml`; API manual ผ่าน **Deploy API Worker** (`deploy-api.yml`, มีตัวเลือก apply D1 migrations) |

ดูเพิ่มเติม: [README.md](../README.md) · [portal/docs/architecture.md](../../portal/docs/architecture.md)
