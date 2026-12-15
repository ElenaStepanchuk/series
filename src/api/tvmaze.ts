import type { Show } from '@/types/show'

const API_URL = 'https://api.tvmaze.com'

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
