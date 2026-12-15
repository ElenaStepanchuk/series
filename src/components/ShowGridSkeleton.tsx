import { useTranslation } from 'react-i18next'
import { Skeleton } from '@/components/ui/skeleton'
import { PAGE_SIZE } from '@/hooks/useShows'

export function ShowGridSkeleton() {
  const { t } = useTranslation()
  return (
    <div role="status" aria-live="polite" aria-label={t('loading')}>
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: PAGE_SIZE }, (_, index) => (
          <li key={index} className="space-y-3">
            <Skeleton className="aspect-[2/3] w-full" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </li>
        ))}
      </ul>
      <span className="sr-only">{t('loading')}</span>
    </div>
  )
}
