import { within, withTimeout } from '@/lib/request'
import {
  cyrillicOrNull,
  findShow,
  loadTrailer,
  matchByName,
  pickUkrainianOverview,
  resolveUkrainianName,
  type TmdbLookup,
  type TmdbTitle,
  type TmdbTranslation,
  type TmdbVideo,
} from '@/lib/tmdbInfo'

const API_URL = 'https://api.themoviedb.org/3'
const API_KEY = import.meta.env.VITE_TMDB_API_KEY as string | undefined
/** After this the request fails and the fallback is used, e.g. the browser translator. */
const TIMEOUT_MS = 8000
/** Sorting does not wait longer for a title: the request goes on and fills the cache. */
const SORT_TRANSLATIONS_TIMEOUT_MS = 2000

export interface TmdbShowInfo {
  tmdbId: number | null
  /** The lookup failed: do not cache the result. */
  incomplete?: boolean
}

export interface TmdbShowName {
  /** Ukrainian title from TMDB, or null if TMDB has none. */
  ukrainianName: string | null
  /** The request failed: do not cache the result. */
  incomplete?: boolean
}

export interface TmdbTrailer {
  trailerUrl: string | null
  /** The request failed: do not cache the result. */
  incomplete?: boolean
}

/** True when a TMDB API key is configured (VITE_TMDB_API_KEY). Without it TMDB is not used. */
export const tmdbEnabled = Boolean(API_KEY)

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const separator = path.includes('?') ? '&' : '?'
  const response = await fetch(`${API_URL}${path}${separator}api_key=${API_KEY}`, {
    signal: withTimeout(TIMEOUT_MS, signal),
  })
  if (!response.ok) throw new Error(`TMDB request failed: ${response.status}`)
  return (await response.json()) as T
}

const translationsCache = new Map<number, Promise<TmdbTranslation[]>>()

/** All translations of a show, cached: the title and the description both come from here. */
function fetchTranslations(tmdbId: number): Promise<TmdbTranslation[]> {
  let lookup = translationsCache.get(tmdbId)
  if (!lookup) {
    lookup = getJson<{ translations: TmdbTranslation[] }>(`/tv/${tmdbId}/translations`).then(
      (response) => response.translations,
    )
    translationsCache.set(tmdbId, lookup)
    lookup.catch(() => translationsCache.delete(tmdbId))
  }
  return lookup
}

type TmdbShow = TmdbTitle & { id: number; first_air_date?: string }

/** Titles of the shows found by `fetchShowInfo`, for `fetchShowName`. */
const titles = new Map<number, TmdbTitle>()

/** The first TV result of `/find` by an external id, or undefined. */
async function findByExternalId(
  id: string | number,
  source: 'imdb_id' | 'tvdb_id',
  signal?: AbortSignal,
): Promise<TmdbShow | undefined> {
  const found = await getJson<{ tv_results: TmdbShow[] }>(
    `/find/${encodeURIComponent(id)}?external_source=${source}&language=uk-UA`,
    signal,
  )
  return found.tv_results[0]
}

/**
 * Finds the TMDB id of a show, or null if TMDB does not know the show. `key` is from
 * `lookupKeyOf`: the IMDb id is tried, then the TheTVDB id, then the name with the premiere year.
 * The title is resolved separately, so that it does not hold back the id.
 */
export async function fetchShowInfo(key: string, signal?: AbortSignal): Promise<TmdbShowInfo> {
  const lookup = JSON.parse(key) as TmdbLookup
  const { show, incomplete } = await findShow<TmdbShow>(
    lookup,
    {
      byImdb: (imdb) => findByExternalId(imdb, 'imdb_id', signal),
      byTvdb: (tvdb) => findByExternalId(tvdb, 'tvdb_id', signal),
      byName: async (name, year) => {
        const { results } = await getJson<{ results: TmdbShow[] }>(
          `/search/tv?query=${encodeURIComponent(name)}&first_air_date_year=${year}`,
          signal,
        )
        return matchByName(results, name, year)
      },
    },
    signal,
  )
  if (!show) return incomplete ? { tmdbId: null, incomplete } : { tmdbId: null }
  titles.set(show.id, show)
  return { tmdbId: show.id }
}

export async function fetchShowName(tmdbId: number): Promise<TmdbShowName> {
  const title = titles.get(tmdbId)
  if (!title) return { ukrainianName: null }
  return resolveUkrainianName(title, () => fetchTranslations(tmdbId))
}

export function fetchTrailer(tmdbId: number): Promise<TmdbTrailer> {
  return loadTrailer(async () => {
    const videos = await getJson<{ results: TmdbVideo[] }>(`/tv/${tmdbId}/videos`)
    return videos.results
  })
}

export async function fetchUkrainianOverview(tmdbId: number): Promise<string | null> {
  return pickUkrainianOverview(await fetchTranslations(tmdbId))
}

const ukrainianNames = new Map<string, string | null>()

/** Ukrainian title of a show by IMDb id, or null. One request per show, cached. */
export async function fetchUkrainianName(imdbId: string, signal?: AbortSignal): Promise<string | null> {
  const cached = ukrainianNames.get(imdbId)
  if (cached !== undefined) return cached
  const found = await getJson<{ tv_results: TmdbShow[] }>(
    `/find/${encodeURIComponent(imdbId)}?external_source=imdb_id&language=uk-UA`,
    signal,
  )
  const tv = found.tv_results[0]
  if (!tv) {
    ukrainianNames.set(imdbId, null)
    return null
  }
  const { ukrainianName, incomplete } = await resolveUkrainianName(tv, () =>
    within(fetchTranslations(tv.id), SORT_TRANSLATIONS_TIMEOUT_MS),
  )
  if (!incomplete) ukrainianNames.set(imdbId, ukrainianName)
  return ukrainianName
}

export interface TmdbSearchHit {
  id: number
  /** The name the search matched, if Cyrillic. For ranking only: it may not be Ukrainian. */
  matchedName: string | null
}

/** Searches TMDB shows by a (Ukrainian) name. TMDB also matches translated titles. Top 10 hits. */
export async function searchTmdbShows(query: string, signal?: AbortSignal): Promise<TmdbSearchHit[]> {
  const { results } = await getJson<{ results: TmdbShow[] }>(
    `/search/tv?query=${encodeURIComponent(query)}&language=uk-UA`,
    signal,
  )
  return results.slice(0, 10).map((hit) => ({ id: hit.id, matchedName: cyrillicOrNull(hit.name) }))
}

export async function fetchImdbId(tmdbId: number, signal?: AbortSignal): Promise<string | null> {
  const ids = await getJson<{ imdb_id: string | null }>(`/tv/${tmdbId}/external_ids`, signal)
  return ids.imdb_id || null
}
