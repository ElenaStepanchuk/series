import { useEffect, useState } from 'react'
import { fetchShowDetails } from '@/api/tvmaze'
import { toShowDetails, type ShowDetails } from '@/lib/details'

const cache = new Map<number, Promise<ShowDetails | null>>()

/** Loads TVMaze details of a show, cached per id. `details` is null if TVMaze has none. */
export function useShowDetails(id: number) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{
    id: number
    attempt: number
    details: ShowDetails | null
    error: boolean
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    let lookup = cache.get(id)
    if (!lookup) {
      lookup = fetchShowDetails(id).then((raw) => raw && toShowDetails(raw))
      cache.set(id, lookup)
    }
    lookup.then(
      (details) => {
        if (!cancelled) setResult({ id, attempt, details, error: false })
      },
      () => {
        cache.delete(id)
        if (!cancelled) setResult({ id, attempt, details: null, error: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [id, attempt])

  const done = result?.id === id && result.attempt === attempt
  return {
    details: done ? result.details : null,
    error: done && result.error,
    loading: !done,
    retry: () => setAttempt((value) => value + 1),
  }
}
