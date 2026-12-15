import { ExternalLink, ImageOff, LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { useTranslatedText } from '@/hooks/useTranslatedText'
import { getYear, htmlToText } from '@/lib/show'
import type { Show } from '@/types/show'

export function ShowCard({ show }: { show: Show }) {
  const { t } = useTranslation()
  const year = getYear(show.premiered)
  const { text: summary, translating } = useTranslatedText(htmlToText(show.summary))

  return (
    <Card className="h-full overflow-hidden pt-0">
      <div className="aspect-[2/3] w-full bg-muted">
        {show.image ? (
          <img
            src={show.image.medium}
            alt={show.name}
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff aria-hidden className="size-8" />
            <span className="text-sm">{t('noPoster')}</span>
          </div>
        )}
      </div>
      <CardHeader>
        <CardTitle className="line-clamp-2">{show.name}</CardTitle>
        {year && <Badge variant="secondary" className="w-fit">{year}</Badge>}
      </CardHeader>
      <CardContent className="relative flex-1" aria-busy={translating}>
        <p className="line-clamp-4 text-sm text-muted-foreground">
          {summary || t('noDescription')}
        </p>
        {translating && (
          <div
            role="status"
            className="absolute inset-x-0 inset-y-0 mx-6 flex items-center justify-center gap-2 rounded-md bg-card/95 text-sm text-muted-foreground"
          >
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
            {t('translating')}
          </div>
        )}
      </CardContent>
      <CardFooter>
        {show.officialSite ? (
          <Button asChild variant="outline" size="sm">
            <a href={show.officialSite} target="_blank" rel="noopener noreferrer">
              {t('trailer')}
              <ExternalLink aria-hidden />
            </a>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            {t('noTrailer')}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
