import { t } from 'elysia'

// Single source for request validation + OpenAPI (/docs) + Eden inference.

const nullable = <T extends Parameters<typeof t.Union>[0][number]>(s: T) => t.Union([s, t.Null()])

export const ErrorShape = t.Object({ error: t.String() })
export const OkShape = t.Object({ ok: t.Boolean() })

const clientFields = {
  id: t.String(),
  branch: t.String(),
  address: t.String(),
  lat: nullable(t.Number()),
  lng: nullable(t.Number()),
  images: t.Array(t.String()),
  badge: nullable(t.String()),
  createdAt: t.Number(),
  updatedAt: t.Number(),
}

/** Normalized row: names decoded to string[], coords rounded. */
export const ClientShape = t.Object({
  ...clientFields,
  name: t.Array(t.String()),
  shopName: t.Array(t.String()),
  notes: nullable(t.String()),
})

/** Raw DB row: names still JSON-encoded strings (`?raw=true`, /search). */
export const RawClientShape = t.Object({
  ...clientFields,
  name: t.String(),
  shopName: t.String(),
  notes: nullable(t.String()),
})

export const ClientMapShape = t.Object({
  ...clientFields,
  name: t.Array(t.String()),
  shopName: t.Array(t.String()),
  notes: t.Null(),
  thumb: nullable(t.String()),
})

/** Lightweight catalog item — name/shopName are RAW db strings here. */
export const ClientListItemShape = t.Object({
  id: t.String(),
  name: t.String(),
  shopName: t.String(),
  branch: t.String(),
  image: nullable(t.String()),
  thumb: nullable(t.String()),
  badge: nullable(t.String()),
  hasNotes: t.Boolean(),
  updatedAt: t.Number(),
  createdAt: t.Number(),
})

/** Tolerant create/update payload — legacy callers send string or string[]
 *  names and may omit fields; normalisation happens in lib/normalize.ts. */
export const ClientInputShape = t.Object({
  id: t.Optional(t.String({ maxLength: 64 })),
  name: t.Optional(t.Any()),
  shopName: t.Optional(t.Any()),
  branch: t.Optional(t.Any()),
  address: t.Optional(t.Any()),
  lat: t.Optional(t.Any()),
  lng: t.Optional(t.Any()),
  images: t.Optional(t.Array(t.Any())),
  badge: t.Optional(t.Any()),
  notes: t.Optional(t.Any()),
})

export const THEME_IDS = new Set(['bubblegum', 'slate', 'glitchpage', 'crt', 'claude', 'rack', 'noc', 'min', 'brut', 'mcky', 'blueprint', 'noir', 'portal'])
