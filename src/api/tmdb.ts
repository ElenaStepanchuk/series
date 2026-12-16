const API_URL = 'https://api.themoviedb.org/3'
const API_KEY = import.meta.env.VITE_TMDB_API_KEY as string | undefined
const CYRILLIC = /[Ѐ-ӿ]/

interface TmdbVideo {
  key: string
  site: string
  type: string
  official: boolean
  published_at: string
}

export interface TmdbShowInfo {
  /** Ukrainian title from TMDB, or null if TMDB has none (it then returns the original title). */
  ukrainianName: string | null
  trailerUrl: string | null
}

/** True when a TMDB API key is configured (VITE_TMDB_API_KEY). Without it TMDB is not used. */
export const tmdbEnabled = Boolean(API_KEY)

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const separator = path.includes('?') ? '&' : '?'
  const response = await fetch(`${API_URL}${path}${separator}api_key=${API_KEY}`, { signal })
  if (!response.ok) throw new Error(`TMDB request failed: ${response.status}`)
  return (await response.json()) as T
}

/** TMDB answers with the original or English title when a Ukrainian one is missing: keep only Cyrillic names. */
function ukrainianOrNull(name: string | undefined): string | null {
  return name && CYRILLIC.test(name) ? name : null
}

/**
 * Finds a show in TMDB by IMDb id (TVMaze `externals.imdb`) and returns its Ukrainian title and
 * YouTube trailer. Both are null when TMDB does not know the show or has no such data.
 */
export async function fetchShowInfo(imdbId: string, signal?: AbortSignal): Promise<TmdbShowInfo> {
  const found = await getJson<{ tv_results: { id: number; name: string }[] }>(
    `/find/${encodeURIComponent(imdbId)}?external_source=imdb_id&language=uk-UA`,
    signal,
  )
  const tv = found.tv_results[0]
  if (!tv) return { ukrainianName: null, trailerUrl: null }
  const { results } = await getJson<{ results: TmdbVideo[] }>(`/tv/${tv.id}/videos`, signal)
  const trailer = results
    .filter((video) => video.site === 'YouTube' && video.type === 'Trailer')
    .sort(
      (a, b) =>
        Number(b.official) - Number(a.official) || b.published_at.localeCompare(a.published_at),
    )[0]
  return {
    ukrainianName: ukrainianOrNull(tv.name),
    trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
  }
}

const ukrainianNames = new Map<string, string | null>()

/** Ukrainian title of a show by IMDb id, or null. One request per show, cached. */
export async function fetchUkrainianName(imdbId: string, signal?: AbortSignal): Promise<string | null> {
  const cached = ukrainianNames.get(imdbId)
  if (cached !== undefined) return cached
  const found = await getJson<{ tv_results: { name: string }[] }>(
    `/find/${encodeURIComponent(imdbId)}?external_source=imdb_id&language=uk-UA`,
    signal,
  )
  const name = ukrainianOrNull(found.tv_results[0]?.name)
  ukrainianNames.set(imdbId, name)
  return name
}

export interface TmdbSearchHit {
  id: number
  ukrainianName: string | null
}

/** Searches TMDB shows by a (Ukrainian) name. TMDB also matches translated titles. Top 10 hits. */
export async function searchTmdbShows(query: string, signal?: AbortSignal): Promise<TmdbSearchHit[]> {
  const { results } = await getJson<{ results: { id: number; name: string }[] }>(
    `/search/tv?query=${encodeURIComponent(query)}&language=uk-UA`,
    signal,
  )
  return results
    .slice(0, 10)
    .map((hit) => ({ id: hit.id, ukrainianName: ukrainianOrNull(hit.name) }))
}

export async function fetchImdbId(tmdbId: number, signal?: AbortSignal): Promise<string | null> {
  const ids = await getJson<{ imdb_id: string | null }>(`/tv/${tmdbId}/external_ids`, signal)
  return ids.imdb_id || null
}
