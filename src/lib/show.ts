/** Returns the release year from an ISO date such as "2013-06-24", or null. */
export function getYear(premiered: string | null): string | null {
  return premiered ? premiered.slice(0, 4) : null
}

/** Converts the HTML summary from TVMaze to plain text. */
export function htmlToText(html: string | null): string {
  if (!html) return ''
  return new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''
}
