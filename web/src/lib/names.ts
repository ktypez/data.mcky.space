/* A record's `name` (ลูกค้า) and `shopName` (ร้าน) are arrays — one record
   may carry several of each. These helpers decide what is shown so the
   list, record sheet, command palette and trash always agree.

   - shopValues(c):   every shop name, else the first customer name — the
                      title line of a record that has no shop.
   - personValues(c): every customer name; when the first name was promoted
                      to the title it is dropped here to avoid repeating it. */
import { toNameArray } from '@ledger/shared'

export { toNameArray }

interface Named {
  names?: unknown
  shopNames?: unknown
  name?: unknown
  shopName?: unknown
}

const shopsOf = (c: Named) => toNameArray(c?.shopNames ?? c?.shopName)
const namesOf = (c: Named) => toNameArray(c?.names ?? c?.name)

export function shopValues(c: Named): string[] {
  const shops = shopsOf(c)
  if (shops.length) return shops
  const names = namesOf(c)
  return names.length ? [names[0]] : []
}

export function personValues(c: Named): string[] {
  const names = namesOf(c)
  return shopsOf(c).length ? names : names.slice(1)
}

export const joinNames = (values: string[], sep = ' / ') => values.join(sep)
