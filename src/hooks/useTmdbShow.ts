import { useEffect, useState } from 'react'
import { fetchShowInfo, tmdbEnabled, type TmdbShowInfo } from '@/api/tmdb'

const cache = new Map<string, Promise<TmdbShowInfo>>()

/**
 * Looks up TMDB data (Ukrainian title, trailer URL) of a show by IMDb id. `loading` is true
 * while the lookup runs. Fields are null if TMDB has no data or the lookup failed.
 * Results are cached per IMDb id.
 */
export function useTmdbShow(imdbId: string | null): TmdbShowInfo & { loading: boolean } {
  const [result, setResult] = useState<{ imdbId: string; info: TmdbShowInfo } | null>(null)
  const enabled = tmdbEnabled && imdbId !== null

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    let lookup = cache.get(imdbId)
    if (!lookup) {
      lookup = fetchShowInfo(imdbId).catch(() => {
        cache.delete(imdbId)
        return { ukrainianName: null, trailerUrl: null }
      })
      cache.set(imdbId, lookup)
    }
    void lookup.then((info) => {
      if (!cancelled) setResult({ imdbId, info })
    })
    return () => {
      cancelled = true
    }
  }, [enabled, imdbId])

  const done = result?.imdbId === imdbId
  return {
    ukrainianName: enabled && done ? result.info.ukrainianName : null,
    trailerUrl: enabled && done ? result.info.trailerUrl : null,
    loading: enabled && !done,
  }
}
