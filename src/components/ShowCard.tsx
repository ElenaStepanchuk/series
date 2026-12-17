import { ExternalLink, ImageOff, LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ShowDetailsDialog } from '@/components/ShowDetailsDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { tmdbEnabled } from '@/api/tmdb'
import { useTranslatedText } from '@/hooks/useTranslatedText'
import { useTmdbShow } from '@/hooks/useTmdbShow'
import { getYear, htmlToText } from '@/lib/show'
import { lookupKeyOf } from '@/lib/tmdbInfo'
import type { Show } from '@/types/show'

export function ShowCard({ show }: { show: Show }) {
  const { t, i18n } = useTranslation()
  const year = getYear(show.premiered)
  const tmdb = useTmdbShow(lookupKeyOf(show))
  // TMDB has proper Ukrainian titles. Without a TMDB key the browser translator is the fallback.
  const { text: translatedName } = useTranslatedText(tmdbEnabled ? '' : show.name)
  const isUkrainian = i18n.resolvedLanguage === 'uk'
  const name = !isUkrainian ? show.name : tmdbEnabled ? (tmdb.ukrainianName ?? show.name) : translatedName
  const { text: summary, translating } = useTranslatedText(htmlToText(show.summary))

  return (
    <Card className="h-full overflow-hidden pt-0 transition-shadow duration-200 ease-out hover:shadow-xl dark:hover:shadow-[0_10px_30px_-5px_color-mix(in_oklab,var(--primary),transparent_60%)] motion-reduce:transition-none">
      <div className="aspect-[2/3] w-full bg-muted">
        {show.image ? (
          <img
            src={show.image.medium}
            alt={name}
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
        <CardTitle className="line-clamp-2">{name}</CardTitle>
        {(year || show.genres.length > 0) && (
          <div className="flex flex-wrap gap-1">
            {year && <Badge variant="secondary">{year}</Badge>}
            {show.genres.slice(0, 3).map((genre) => (
              <Badge key={genre} variant="outline">
                {t(`genres.${genre}`, { defaultValue: genre })}
              </Badge>
            ))}
          </div>
        )}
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
      <CardFooter className="flex-wrap gap-2">
        <ShowDetailsDialog
          show={show}
          name={name}
          tmdbId={tmdb.tmdbId}
          tmdbLoading={tmdb.lookupLoading}
          onOpen={tmdb.retry}
        />
        {tmdb.trailerUrl ? (
          <Button asChild variant="outline" size="sm">
            <a href={tmdb.trailerUrl} target="_blank" rel="noopener noreferrer">
              {t('trailer')}
              <ExternalLink aria-hidden />
            </a>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            {tmdb.loading ? t('trailerLoading') : t('noTrailer')}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
