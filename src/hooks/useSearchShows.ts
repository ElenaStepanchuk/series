import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchImdbId, searchTmdbShows, tmdbEnabled } from '@/api/tmdb'
import { lookupShowByImdb, searchShows } from '@/api/tvmaze'
import { rankByName } from '@/lib/search'
import { translateToEnglish, translateToUkrainian } from '@/lib/translator'
import type { Show } from '@/types/show'

const DEBOUNCE_MS = 300

async function findEnglish(query: string, signal: AbortSignal): Promise<Show[]> {
  const found = await searchShows(query, signal)
  return rankByName(found, query, (show) => show.name)
}

/**
 * Ukrainian, with TMDB: TMDB searches Ukrainian titles. Each hit is mapped to a TVMaze show
 * through its IMDb id, and the matches are ranked by their Ukrainian title (the TVMaze name if
 * TMDB has no Ukrainian one).
 */
async function findUkrainianWithTmdb(query: string, signal: AbortSignal): Promise<Show[]> {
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
  return rankByName([...unique.values()], query, (entry) => entry.name).map((entry) => entry.show)
}

/**
 * Ukrainian, without a TMDB key: TVMaze only knows English names, so the query is translated to English for the
 * API call, and the matches (plus the shows already loaded in the catalog) are compared with
 * the Ukrainian query by their translated names.
 */
async function findUkrainian(
  query: string,
  catalog: Show[],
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
  return rankByName(candidates, query, (show) => names.get(show.id) ?? show.name)
}

interface SearchResult {
  key: string
  shows: Show[]
  error: Error | null
}

/** Searches shows by name (debounced). `catalog` is the list of shows already loaded. */
export function useSearchShows(query: string, catalog: Show[]) {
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
    const search =
      language !== 'uk'
        ? findEnglish(debounced, controller.signal)
        : tmdbEnabled
          ? findUkrainianWithTmdb(debounced, controller.signal)
          : findUkrainian(debounced, catalog, controller.signal)
    search
      .then((shows) => setResult({ key, shows, error: null }))
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          key,
          shows: [],
          error: reason instanceof Error ? reason : new Error(String(reason)),
        })
      })
    return () => controller.abort()
  }, [debounced, language, catalog, key])

  const active = trimmed !== ''
  const ready = active && debounced === trimmed && result?.key === key
  return {
    active,
    loading: active && !ready,
    error: ready ? result.error : null,
    shows: ready ? result.shows : [],
    resultKey: key,
    retry: () => setAttempt((n) => n + 1),
  }
}
