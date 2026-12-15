function normalize(text: string): string {
  return text.trim().toLocaleLowerCase()
}

/**
 * How well a name matches a query, case-insensitive. 0 is best:
 * 0 exact, 1 name starts with query, 2 a word starts with query, 3 query is inside the name.
 * Returns null when the query is not in the name.
 */
export function matchTier(name: string, query: string): number | null {
  const n = normalize(name)
  const q = normalize(query)
  if (!q) return null
  if (n === q) return 0
  if (n.startsWith(q)) return 1
  if (n.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(q))) return 2
  return n.includes(q) ? 3 : null
}

/** Keeps items whose name matches, ordered from best to worst match, then alphabetically. */
export function rankByName<T>(items: T[], query: string, getName: (item: T) => string): T[] {
  return items
    .map((item) => ({ item, name: getName(item), tier: matchTier(getName(item), query) }))
    .filter((entry): entry is { item: T; name: string; tier: number } => entry.tier !== null)
    .sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name))
    .map((entry) => entry.item)
}
