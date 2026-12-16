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

/** Rank of an item that matches only by genre: after every name match. */
const GENRE_TIER = 4

/** Short forms people type for a genre, after hyphens are replaced with spaces. */
const GENRE_SYNONYMS: Record<string, string> = { 'sci fi': 'science fiction' }

const spaceHyphens = (text: string) => normalize(text).replaceAll('-', ' ')

/** A genre matches when it, or one of its words, starts with the query ("sci" finds "Science-Fiction"). */
export function matchesGenre(genres: string[], query: string): boolean {
  const spaced = spaceHyphens(query)
  const wanted = GENRE_SYNONYMS[spaced] ?? spaced
  return genres.some((genre) => {
    const tier = matchTier(spaceHyphens(genre), wanted)
    return tier !== null && tier <= 2
  })
}

/**
 * Pairs each show with the name its card shows: the looked-up one, else its own.
 * Lookups run `chunk` at a time to stay within the API rate limit.
 */
export async function withShownNames<T extends { name: string }>(
  shows: T[],
  lookup: (show: T) => Promise<string | null>,
  chunk = 10,
): Promise<{ show: T; name: string }[]> {
  const entries: { show: T; name: string }[] = []
  for (let start = 0; start < shows.length; start += chunk) {
    const batch = shows.slice(start, start + chunk)
    entries.push(
      ...(await Promise.all(
        batch.map(async (show) => ({ show, name: (await lookup(show)) ?? show.name })),
      )),
    )
  }
  return entries
}

interface SearchStateInput {
  /** The name search has answered for the current query. */
  ready: boolean
  found: number
  /** The catalog changed after that answer, so a new one is on its way. */
  stale: boolean
  catalogLoading: boolean
  catalogError: Error | null
}

/**
 * Genres are searched among the loaded catalog shows only, so an empty result means "nothing
 * found" only once the catalog has arrived.
 */
export function searchState({ ready, found, stale, catalogLoading, catalogError }: SearchStateInput) {
  if (!ready) return { loading: true, error: null }
  if (found > 0) return { loading: false, error: null }
  if (catalogError) return { loading: false, error: catalogError }
  return { loading: catalogLoading || stale, error: null }
}

/**
 * Keeps items whose name matches (or, with `getGenres`, whose genre matches), ordered from best
 * to worst match, then alphabetically. Name matches always come before genre-only matches.
 */
export function rankByName<T>(
  items: T[],
  query: string,
  getName: (item: T) => string,
  getGenres?: (item: T) => string[],
): T[] {
  return items
    .map((item) => ({
      item,
      name: getName(item),
      tier:
        matchTier(getName(item), query) ??
        (getGenres && matchesGenre(getGenres(item), query) ? GENRE_TIER : null),
    }))
    .filter((entry): entry is { item: T; name: string; tier: number } => entry.tier !== null)
    .sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name))
    .map((entry) => entry.item)
}
