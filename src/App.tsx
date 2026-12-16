import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorAlert } from '@/components/ErrorAlert'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { SearchInput } from '@/components/SearchInput'
import { SearchResults } from '@/components/SearchResults'
import { ShowGrid } from '@/components/ShowGrid'
import { ShowGridSkeleton } from '@/components/ShowGridSkeleton'
import { ShowsPagination } from '@/components/ShowsPagination'
import { ThemeSwitcher } from '@/components/ThemeSwitcher'
import { useSearchShows } from '@/hooks/useSearchShows'
import { useShows } from '@/hooks/useShows'

export default function App() {
  const { t } = useTranslation()
  const catalog = useShows()
  const [query, setQuery] = useState('')
  const search = useSearchShows(query, catalog)

  return (
    <div className="min-h-svh bg-linear-to-br from-primary/15 via-background to-accent/25 bg-fixed text-foreground">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <h1 className="text-2xl font-semibold tracking-tight">{t('appTitle')}</h1>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8">
        <SearchInput value={query} onChange={setQuery} />
        {search.active ? (
          search.error ? (
            <ErrorAlert onRetry={search.retry} />
          ) : search.loading ? (
            <ShowGridSkeleton />
          ) : (
            <SearchResults key={search.resultKey} shows={search.shows} />
          )
        ) : (
          <>
            {catalog.error ? (
              <ErrorAlert onRetry={catalog.retry} />
            ) : catalog.loading ? (
              <ShowGridSkeleton />
            ) : (
              <ShowGrid shows={catalog.shows} />
            )}
            {!catalog.error && (
              <ShowsPagination
                page={catalog.page}
                totalPages={catalog.totalPages}
                hasPrevious={catalog.hasPrevious}
                hasNext={catalog.hasNext}
                disabled={catalog.loading}
                onPrevious={catalog.goToPrevious}
                onNext={catalog.goToNext}
              />
            )}
          </>
        )}
      </main>
    </div>
  )
}
