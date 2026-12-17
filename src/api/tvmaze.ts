import { withTimeout } from '@/lib/request'
import type { RawShowDetails, Show } from '@/types/show'

const API_URL = 'https://api.tvmaze.com'
const DETAILS_TIMEOUT_MS = 8000

/**
 * Fetches one page of the TVMaze show index (up to 250 shows).
 * TVMaze answers 404 for a page past the end of the index: that is returned as an empty list.
 */
export async function fetchShowsPage(
  page: number,
  signal?: AbortSignal,
): Promise<Show[]> {
  const response = await fetch(`${API_URL}/shows?page=${page}`, { signal })
  if (response.status === 404) return []
  if (!response.ok) {
    throw new Error(`TVMaze request failed: ${response.status}`)
  }
  return (await response.json()) as Show[]
}

/** Searches TVMaze shows by name. The API returns fuzzy matches ordered by its own score. */
export async function searchShows(query: string, signal?: AbortSignal): Promise<Show[]> {
  const response = await fetch(`${API_URL}/search/shows?q=${encodeURIComponent(query)}`, {
    signal,
  })
  if (!response.ok) {
    throw new Error(`TVMaze search failed: ${response.status}`)
  }
  const results = (await response.json()) as { show: Show }[]
  return results.map((result) => result.show)
}

export async function lookupShowByImdb(imdbId: string, signal?: AbortSignal): Promise<Show | null> {
  const response = await fetch(`${API_URL}/lookup/shows?imdb=${encodeURIComponent(imdbId)}`, {
    signal,
  })
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`TVMaze lookup failed: ${response.status}`)
  }
  return (await response.json()) as Show
}

export async function fetchShowDetails(
  id: number,
  signal?: AbortSignal,
): Promise<RawShowDetails | null> {
  const response = await fetch(
    `${API_URL}/shows/${id}?embed[]=cast&embed[]=crew&embed[]=seasons`,
    { signal: withTimeout(DETAILS_TIMEOUT_MS, signal) },
  )
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`TVMaze request failed: ${response.status}`)
  }
  return (await response.json()) as RawShowDetails
}

async function showsPageExists(page: number, signal?: AbortSignal): Promise<boolean> {
  const response = await fetch(`${API_URL}/shows?page=${page}`, { method: 'HEAD', signal })
  if (response.status === 404) return false
  if (!response.ok) {
    throw new Error(`TVMaze request failed: ${response.status}`)
  }
  return true
}

/**
 * Finds the number of the last page of the show index. Cheap HEAD requests only:
 * doubles the page number until it is past the end, then bisects.
 */
export async function findLastShowsPage(signal?: AbortSignal): Promise<number> {
  let low = 0
  let high = 1
  while (await showsPageExists(high, signal)) {
    low = high
    high *= 2
  }
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2)
    if (await showsPageExists(middle, signal)) low = middle
    else high = middle
  }
  return low
}
