import type { Show } from '@/types/show'

/** Returns the release year from an ISO date such as "2013-06-24", or null. */
export function getYear(premiered: string | null): string | null {
  return premiered ? premiered.slice(0, 4) : null
}

/** Converts the HTML summary from TVMaze to plain text. */
export function htmlToText(html: string | null): string {
  if (!html) return ''
  return new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''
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
