import { useEffect, useState } from 'react'
import {
  fetchShowInfo,
  fetchShowName,
  fetchTrailer,
  tmdbEnabled,
  type TmdbShowInfo,
  type TmdbShowName,
  type TmdbTrailer,
} from '@/api/tmdb'
import { keepKnown } from '@/lib/tmdbInfo'

const infoCache = new Map<string, Promise<TmdbShowInfo>>()
const nameCache = new Map<number, Promise<TmdbShowName>>()
const trailerCache = new Map<number, Promise<TmdbTrailer>>()

const FAILED_INFO: TmdbShowInfo = { tmdbId: null, incomplete: true }
const FAILED_NAME: TmdbShowName = { ukrainianName: null, incomplete: true }
const FAILED_TRAILER: TmdbTrailer = { trailerUrl: null, incomplete: true }

/**
 * A lookup cached per key; incomplete results are not cached. `attempt` asks again, and the
 * data of the previous attempt stays while that runs. Nothing is requested for a null key.
 */
function useLookup<K, T extends { incomplete?: boolean }>(
  cache: Map<K, Promise<T>>,
  key: K | null,
  load: (key: K) => Promise<T>,
  failed: T,
  attempt: number,
): { data: T | null; loading: boolean } {
  const [result, setResult] = useState<{ key: K; attempt: number; data: T } | null>(null)

  useEffect(() => {
    if (key === null) return
    let cancelled = false
    let lookup = cache.get(key)
    if (!lookup) {
      lookup = load(key)
        .catch(() => failed)
        .then((data) => {
          if (data.incomplete) cache.delete(key)
          return data
        })
      cache.set(key, lookup)
    }
    void lookup.then((data) => {
      if (cancelled) return
      setResult((previous) => ({
        key,
        attempt,
        data: keepKnown(previous?.key === key ? previous.data : null, data),
      }))
    })
    return () => {
      cancelled = true
    }
  }, [cache, key, load, failed, attempt])

  const data = key !== null && result?.key === key ? result.data : null
  return { data, loading: key !== null && (data === null || result?.attempt !== attempt) }
}

/**
 * TMDB data of a show by its lookup key (`lookupKeyOf`). The title and the trailer are loaded separately after the id,
 * so that neither holds back the other. `lookupLoading` is true while the id is loading,
 * `loading` while the id or the trailer is. A failed request is not repeated by itself: `retry`
 * asks once more, and does nothing if everything succeeded or is still running.
 */
export function useTmdbShow(lookupKey: string | null) {
  const [attempt, setAttempt] = useState(0)
  const info = useLookup(
    infoCache,
    tmdbEnabled ? lookupKey : null,
    fetchShowInfo,
    FAILED_INFO,
    attempt,
  )
  const name = useLookup(
    nameCache,
    info.data?.tmdbId ?? null,
    fetchShowName,
    FAILED_NAME,
    attempt,
  )
  const trailer = useLookup(
    trailerCache,
    info.data?.tmdbId ?? null,
    fetchTrailer,
    FAILED_TRAILER,
    attempt,
  )
  const loading = info.loading || trailer.loading

  return {
    ukrainianName: name.data?.ukrainianName ?? null,
    tmdbId: info.data?.tmdbId ?? null,
    trailerUrl: trailer.data?.trailerUrl ?? null,
    lookupLoading: info.loading,
    loading,
    retry: () => {
      const failed = info.data?.incomplete || name.data?.incomplete || trailer.data?.incomplete
      if (!loading && !name.loading && failed) setAttempt(attempt + 1)
    },
  }
}
