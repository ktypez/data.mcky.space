import { clientClip } from '@ledger/shared'
import type { ClientDbRow } from '../db/schema'
import { normalizeBranch, toNameArray } from './normalize'

/** Clipboard text for a DB row — byte-for-byte the web copy button output. */
export function rowClip(row: Pick<ClientDbRow, 'name' | 'shopName' | 'branch' | 'address' | 'lat' | 'lng'>): string {
  return clientClip({
    names: toNameArray(row.name),
    shopNames: toNameArray(row.shopName),
    branch: normalizeBranch(row.branch),
    address: row.address,
    lat: row.lat,
    lng: row.lng,
  })
}
