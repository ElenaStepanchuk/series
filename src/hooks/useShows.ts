import { useEffect, useState } from 'react'
import { fetchShowsPage, findLastShowsPage } from '@/api/tvmaze'
import { sortNewestFirst } from '@/lib/show'
import type { Show } from '@/types/show'

export const PAGE_SIZE = 24

/**
 * The catalog, newest premieres first. TVMaze lists shows by id, and newer shows have higher
 * ids, so the API pages are loaded from the last one backwards and each one is sorted by
 * premiere date. The order across API pages is therefore approximate.
 */
export function useShows() {
  const [shows, setShows] = useState<Show[]>([])
  // The next API page to load, counting down to 0. null until the last page is found.
  const [nextApiPage, setNextApiPage] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const [requestedPage, setRequestedPage] = useState(0)
  const [error, setError] = useState<Error | null>(null)

  // Past the end of the catalog the last full screen is shown.
  const lastPage = Math.max(0, Math.ceil(shows.length / PAGE_SIZE) - 1)
  const page = done ? Math.min(requestedPage, lastPage) : requestedPage

  const needsMore = !done && (page + 1) * PAGE_SIZE > shows.length
  const loading = needsMore && error === null

  useEffect(() => {
    if (!needsMore || error) return
    const controller = new AbortController()
    const load = async () => {
      if (nextApiPage === null) {
        setNextApiPage(await findLastShowsPage(controller.signal))
        return
      }
      const batch = await fetchShowsPage(nextApiPage, controller.signal)
      setShows((previous) => [...previous, ...sortNewestFirst(batch)])
      setNextApiPage(nextApiPage - 1)
      if (nextApiPage === 0) setDone(true)
    }
    load().catch((reason: unknown) => {
      if (controller.signal.aborted) return
      setError(reason instanceof Error ? reason : new Error(String(reason)))
    })
    return () => controller.abort()
  }, [needsMore, error, nextApiPage])

  return {
    loadedShows: shows,
    shows: shows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    page: page + 1,
    totalPages: done ? lastPage + 1 : null,
    loading,
    error,
    hasPrevious: page > 0,
    hasNext: !done || page < lastPage,
    goToPrevious: () => setRequestedPage(Math.max(0, page - 1)),
    goToNext: () => setRequestedPage(page + 1),
    retry: () => setError(null),
  }
}
