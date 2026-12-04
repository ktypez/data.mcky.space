/* The single search box lives in the top bar and filters the ledger list.
   (Replaces the ⌘K command palette and the old in-page search field.) */

export const search = $state({ q: '' })

let box: HTMLInputElement | null = null

/** Top bar registers its <input> so `/` and ⌘K can focus it from anywhere. */
export function registerSearchBox(el: HTMLInputElement | undefined): void {
  box = el ?? null
}

export function focusSearch(): void {
  if (!box) return
  box.focus()
  box.select()
}
