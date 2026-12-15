import { useTranslation } from 'react-i18next'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'

interface ShowsPaginationProps {
  page: number
  totalPages: number | null
  hasPrevious: boolean
  hasNext: boolean
  disabled: boolean
  onPrevious: () => void
  onNext: () => void
}

export function ShowsPagination({
  page,
  totalPages,
  hasPrevious,
  hasNext,
  disabled,
  onPrevious,
  onNext,
}: ShowsPaginationProps) {
  const { t } = useTranslation()

  const handle = (enabled: boolean, action: () => void) => (event: React.MouseEvent) => {
    event.preventDefault()
    if (enabled) action()
  }
  const canPrevious = hasPrevious && !disabled
  const canNext = hasNext && !disabled
  const disabledClass = 'pointer-events-none opacity-50'

  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#"
            text={t('previous')}
            aria-disabled={!canPrevious}
            className={canPrevious ? undefined : disabledClass}
            onClick={handle(canPrevious, onPrevious)}
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink
            href="#"
            isActive
            size="default"
            onClick={(event) => event.preventDefault()}
          >
            {totalPages === null
              ? t('page', { page })
              : t('pageOf', { page, total: totalPages })}
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            href="#"
            text={t('next')}
            aria-disabled={!canNext}
            className={canNext ? undefined : disabledClass}
            onClick={handle(canNext, onNext)}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
