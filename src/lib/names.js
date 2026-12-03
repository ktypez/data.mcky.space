/* =====================================================================
   NAME DISPLAY — a record's `name` (ลูกค้า) and `shopName` (ร้าน) are
   arrays: one record may carry several of each. These helpers pick the
   values to show, so the list rows, detail sheet, command palette and
   trash all agree on what "the shop name" and "the customer name" mean.

   The UI layer hands us the normalized shape (`names` / `shopNames`), but
   raw API rows (`name` / `shopName`, already coerced to arrays server-side)
   go through here too, so both are accepted.

   - shopValues(c):   every shop name, else the first customer name — the
                      title line of a record that has no shop.
   - personValues(c): every customer name. When a record has no shop the
                      first name is promoted to the title, so it is dropped
                      here to avoid showing it twice.
   ===================================================================== */

/** Coerce any of array / JSON string / plain string into a clean string[]. */
export function toNameArray(value) {
  if (Array.isArray(value)) return value.filter((v) => typeof v === 'string' && v.trim());
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.filter((v) => typeof v === 'string' && v.trim());
      } catch { /* legacy plain string — fall through */ }
    }
    return [value];
  }
  return [];
}

const shopsOf = (c) => toNameArray(c?.shopNames ?? c?.shopName);
const namesOf = (c) => toNameArray(c?.names ?? c?.name);

/** Shop-name line values (falls back to the first customer name). */
export function shopValues(c) {
  const shops = shopsOf(c);
  if (shops.length) return shops;
  const names = namesOf(c);
  return names.length ? [names[0]] : [];
}

/** Customer-name line values (drops the title when it fell back to a name). */
export function personValues(c) {
  const names = namesOf(c);
  return shopsOf(c).length ? names : names.slice(1);
}

/** Join values for a single display line, e.g. "ร้าน A / ร้าน B". */
export const joinNames = (values, sep = ' / ') => values.join(sep);
