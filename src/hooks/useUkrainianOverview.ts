import { useEffect, useState } from 'react'
import { fetchUkrainianOverview } from '@/api/tmdb'

const cache = new Map<number, Promise<string | null>>()

/** Ukrainian description from TMDB, cached per show. Nothing is requested for a null id. */
export function useUkrainianOverview(tmdbId: number | null) {
  const [result, setResult] = useState<{ tmdbId: number; overview: string | null } | null>(null)

  useEffect(() => {
    if (tmdbId === null) return
    let cancelled = false
    let lookup = cache.get(tmdbId)
    if (!lookup) {
      lookup = fetchUkrainianOverview(tmdbId).catch(() => {
        cache.delete(tmdbId)
        return null
      })
      cache.set(tmdbId, lookup)
    }
    void lookup.then((overview) => {
      if (!cancelled) setResult({ tmdbId, overview })
    })
    return () => {
      cancelled = true
    }
  }, [tmdbId])

  const done = tmdbId !== null && result?.tmdbId === tmdbId
  return { overview: done ? result.overview : null, loading: tmdbId !== null && !done }
}
