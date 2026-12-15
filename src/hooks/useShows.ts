import { useEffect, useState } from 'react'
import { fetchShowsPage } from '@/api/tvmaze'
import type { Show } from '@/types/show'

export const PAGE_SIZE = 24

export function useShows() {
  const [shows, setShows] = useState<Show[]>([])
  const [nextApiPage, setNextApiPage] = useState(0)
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
    fetchShowsPage(nextApiPage, controller.signal)
      .then((batch) => {
        setShows((previous) => [...previous, ...batch])
        setNextApiPage((n) => n + 1)
        if (batch.length === 0) setDone(true)
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return
        setError(reason instanceof Error ? reason : new Error(String(reason)))
      })
    return () => controller.abort()
  }, [needsMore, error, nextApiPage])

  return {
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
