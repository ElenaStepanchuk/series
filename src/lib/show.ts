import { separateBlocks, toLines } from '@/lib/html'
import type { Show } from '@/types/show'

export function getYear(premiered: string | null): string | null {
  return premiered ? premiered.slice(0, 4) : null
}

export function htmlToText(html: string | null): string {
  if (!html) return ''
  const body = new DOMParser().parseFromString(separateBlocks(html), 'text/html').body
  return toLines(body.textContent ?? '').join('\n')
}

/** Returns a copy sorted from the newest premiere to the oldest. Shows without a date go last. */
export function sortNewestFirst(shows: Show[]): Show[] {
  return [...shows].sort((a, b) => {
    if (a.premiered === b.premiered) return b.id - a.id
    if (!a.premiered) return 1
    if (!b.premiered) return -1
    return b.premiered.localeCompare(a.premiered)
  })
}
