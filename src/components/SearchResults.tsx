import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ShowGrid } from '@/components/ShowGrid'
import { ShowsPagination } from '@/components/ShowsPagination'
import { PAGE_SIZE } from '@/hooks/useShows'
import type { Show } from '@/types/show'

/** Search results split into screens of PAGE_SIZE. Remount (via `key`) to go back to screen 1. */
export function SearchResults({ shows }: { shows: Show[] }) {
  const { t } = useTranslation()
  const [page, setPage] = useState(0)
  const totalPages = Math.ceil(shows.length / PAGE_SIZE)

  if (shows.length === 0) {
    return (
      <div role="status" className="py-16 text-center">
        <p className="text-lg font-medium">{t('noResults')}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t('noResultsHint')}</p>
      </div>
    )
  }

  return (
    <>
      <ShowGrid shows={shows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)} />
      {totalPages > 1 && (
        <ShowsPagination
          page={page + 1}
          totalPages={totalPages}
          hasPrevious={page > 0}
          hasNext={page < totalPages - 1}
          disabled={false}
          onPrevious={() => setPage(page - 1)}
          onNext={() => setPage(page + 1)}
        />
      )}
    </>
  )
}
