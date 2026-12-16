import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchImdbId, fetchUkrainianName, searchTmdbShows, tmdbEnabled } from '@/api/tmdb'
import { lookupShowByImdb, searchShows } from '@/api/tvmaze'
import { matchesGenre, rankByName, searchState, withShownNames } from '@/lib/search'
import { translateToEnglish, translateToUkrainian } from '@/lib/translator'
import type { Show } from '@/types/show'

const DEBOUNCE_MS = 300

type GenreNames = (show: Show) => string[]

/** Name matches from TVMaze, plus name and genre matches among the shows already loaded in the catalog. */
async function findEnglish(
  query: string,
  catalog: Show[],
  genreNames: GenreNames,
  signal: AbortSignal,
): Promise<Show[]> {
  const found = await searchShows(query, signal)
  const candidates = [...new Map([...found, ...catalog].map((show) => [show.id, show])).values()]
  return rankByName(candidates, query, (show) => show.name, genreNames)
}

/**
 * Ukrainian, with TMDB: TMDB searches Ukrainian titles. Each hit is mapped to a TVMaze show
 * through its IMDb id, and the matches are ranked by their Ukrainian title (the TVMaze name if
 * TMDB has no Ukrainian one).
 */
async function findUkrainianWithTmdb(
  query: string,
  catalog: Show[],
  genreNames: GenreNames,
  signal: AbortSignal,
): Promise<Show[]> {
  const hits = await searchTmdbShows(query, signal)
  const entries = await Promise.all(
    hits.map(async (hit) => {
      try {
        const imdbId = await fetchImdbId(hit.id, signal)
        const show = imdbId ? await lookupShowByImdb(imdbId, signal) : null
        return show ? { show, name: hit.ukrainianName ?? show.name } : null
      } catch (reason) {
        if (signal.aborted) throw reason
        return null
      }
    }),
  )
  const unique = new Map<number, { show: Show; name: string }>()
  for (const entry of entries) if (entry) unique.set(entry.show.id, entry)
  // Catalog shows join by genre. Their Ukrainian titles are looked up so they sort as their cards read.
  const byGenre = catalog.filter(
    (show) => !unique.has(show.id) && matchesGenre(genreNames(show), query),
  )
  const named = await withShownNames(byGenre, async (show) => {
    const imdbId = show.externals.imdb
    if (!imdbId) return null
    try {
      return await fetchUkrainianName(imdbId, signal)
    } catch (reason) {
      if (signal.aborted) throw reason
      return null
    }
  })
  return rankByName(
    [...unique.values(), ...named],
    query,
    (entry) => entry.name,
    (entry) => genreNames(entry.show),
  ).map((entry) => entry.show)
}

/**
 * Ukrainian, without a TMDB key: TVMaze only knows English names, so the query is translated to English for the
 * API call, and the matches (plus the shows already loaded in the catalog) are compared with
 * the Ukrainian query by their translated names.
 */
async function findUkrainian(
  query: string,
  catalog: Show[],
  genreNames: GenreNames,
  signal: AbortSignal,
): Promise<Show[]> {
  const english = (await translateToEnglish(query)) ?? query
  const found = await searchShows(english, signal)
  const candidates = [...new Map([...found, ...catalog].map((show) => [show.id, show])).values()]
  const names = new Map<number, string>()
  await Promise.all(
    candidates.map(async (show) => {
      names.set(show.id, (await translateToUkrainian(show.name)) ?? show.name)
    }),
  )
  return rankByName(candidates, query, (show) => names.get(show.id) ?? show.name, genreNames)
}

interface Catalog {
  loadedShows: Show[]
  loading: boolean
  error: Error | null
  retry: () => void
}

interface SearchResult {
  key: string
  catalog: Show[]
  shows: Show[]
  error: Error | null
}

/** Searches shows by name and genre (debounced). Genres are matched among the loaded catalog. */
export function useSearchShows(query: string, source: Catalog) {
  const catalog = source.loadedShows
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage === 'uk' ? 'uk' : 'en'
  const trimmed = query.trim()
  const [debounced, setDebounced] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<SearchResult | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(trimmed), trimmed ? DEBOUNCE_MS : 0)
    return () => clearTimeout(timer)
  }, [trimmed])

  const key = `${language}|${attempt}|${debounced}`

  useEffect(() => {
    if (!debounced) return
    const controller = new AbortController()
    const genreNames: GenreNames = (show) =>
      show.genres.map((genre) => i18n.t(`genres.${genre}`, { lng: language, defaultValue: genre }))
    const search =
      language !== 'uk'
        ? findEnglish(debounced, catalog, genreNames, controller.signal)
        : tmdbEnabled
          ? findUkrainianWithTmdb(debounced, catalog, genreNames, controller.signal)
          : findUkrainian(debounced, catalog, genreNames, controller.signal)
    search
      .then((shows) => setResult({ key, catalog, shows, error: null }))
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          key,
          catalog,
          shows: [],
          error: reason instanceof Error ? reason : new Error(String(reason)),
        })
      })
    return () => controller.abort()
  }, [debounced, language, catalog, key, i18n])

  const active = trimmed !== ''
  const ready = active && debounced === trimmed && result?.key === key
  const shows = ready ? result.shows : []
  const searchError = ready ? result.error : null
  const state = searchState({
    ready,
    found: shows.length,
    stale: ready && result.catalog !== catalog,
    catalogLoading: source.loading,
    catalogError: source.error,
  })
  return {
    active,
    loading: active && !searchError && state.loading,
    error: searchError ?? (active ? state.error : null),
    shows,
    resultKey: key,
    retry: () => {
      if (source.error) source.retry()
      setAttempt((n) => n + 1)
    },
  }
}
