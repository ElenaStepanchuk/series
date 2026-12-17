import { ExternalLink, ImageOff, LoaderCircle, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useShowDetails } from '@/hooks/useShowDetails'
import { useTranslatedText } from '@/hooks/useTranslatedText'
import { useUkrainianOverview } from '@/hooks/useUkrainianOverview'
import { formatRange, isEmptyDetails, type ShowDetails } from '@/lib/details'
import { toLines } from '@/lib/html'
import { isOverviewPending } from '@/lib/tmdbInfo'
import { htmlToText } from '@/lib/show'
import type { Show } from '@/types/show'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

interface Props {
  show: Show
  name: string
  tmdbId: number | null
  tmdbLoading: boolean
  onOpen: () => void
}

export function ShowDetailsDialog(props: Props) {
  const { t } = useTranslation()

  return (
    <Dialog onOpenChange={(open) => open && props.onOpen()}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm" aria-label={t('detailsOf', { name: props.name })}>
          {t('details')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl" closeLabel={t('close')} aria-describedby={undefined}>
        <DialogTitle>{props.name}</DialogTitle>
        <DetailsBody {...props} />
      </DialogContent>
    </Dialog>
  )
}

/** Mounted only while the dialog is open, so details are requested on demand. */
function DetailsBody({ show, name, tmdbId, tmdbLoading }: Omit<Props, 'onOpen'>) {
  const { t, i18n } = useTranslation()
  const { details, error, loading, retry } = useShowDetails(show.id)
  const isUkrainian = i18n.resolvedLanguage === 'uk'
  const original = htmlToText(show.summary).trim()
  const ukrainian = useUkrainianOverview(isUkrainian ? tmdbId : null)
  const tmdbOverview = ukrainian.overview
  const waiting = isUkrainian && isOverviewPending(tmdbId, tmdbLoading, ukrainian.loading)
  const translation = useTranslatedText(tmdbOverview || waiting ? '' : original)
  const summary = tmdbOverview ?? translation.text
  const translating = waiting || translation.translating

  // The grid sits inside the scroll box: as the box itself it would squeeze the poster row.
  return (
    <div
      role="region"
      tabIndex={0}
      aria-label={t('showInfo')}
      className="overflow-y-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
        <div className="mx-auto aspect-[2/3] w-40 self-start overflow-hidden rounded-lg bg-muted sm:w-full">
          {show.image ? (
            <img src={show.image.medium} alt={name} className="size-full object-cover" />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <ImageOff aria-hidden className="size-8" />
              <span>{t('noPoster')}</span>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          {translating ? (
            <div role="status" className="flex items-center gap-2 text-muted-foreground">
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              {t('translating')}
            </div>
          ) : (
            toLines(summary).map((paragraph, index) => (
              <p key={index} className="leading-relaxed">
                {paragraph}
              </p>
            ))
          )}
          {loading ? (
            <div role="status" aria-label={t('detailsLoading')} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : error ? (
            <div role="alert" className="flex flex-col items-start gap-2">
              <p>{t('detailsError')}</p>
              <Button variant="outline" size="sm" onClick={retry}>
                {t('retry')}
              </Button>
            </div>
          ) : !details || isEmptyDetails(details) ? (
            <p role="status" className="text-muted-foreground">
              {t('noDetails')}
            </p>
          ) : (
            <Details details={details} />
          )}
        </div>
      </div>
    </div>
  )
}

function Details({ details }: { details: ShowDetails }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? 'en'
  const dateFormat = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' })
  const formatDate = (value: string) => dateFormat.format(new Date(value))
  // 2023-01-01 was a Sunday.
  const formatDay = (day: string) => {
    const index = WEEKDAYS.indexOf(day)
    return index < 0
      ? day
      : new Intl.DateTimeFormat(language, { weekday: 'long', timeZone: 'UTC' }).format(
          new Date(Date.UTC(2023, 0, 1 + index)),
        )
  }
  const formatTimezone = (timeZone: string) =>
    new Intl.DateTimeFormat(language, { timeZone, timeZoneName: 'longGeneric' })
      .formatToParts()
      .find((part) => part.type === 'timeZoneName')?.value
  const zone =
    details.scheduleTime && details.timezone ? formatTimezone(details.timezone) : undefined
  const time = zone ? `${details.scheduleTime} (${zone})` : details.scheduleTime
  const translate = (group: string, value: string) =>
    t(`${group}.${value}`, { defaultValue: value })

  const facts: [string, string | null][] = [
    ['status', details.status && translate('statuses', details.status)],
    ['type', details.type && translate('showTypes', details.type)],
    ['showLanguage', details.language && translate('languages', details.language)],
    ['genre', details.genres.map((genre) => translate('genres', genre)).join(', ')],
    ['rating', details.rating ? `${new Intl.NumberFormat(language).format(details.rating)} / 10` : null],
    ['runtime', details.runtime ? t('minutes', { value: details.runtime }) : null],
    ['premiered', details.premiered && formatDate(details.premiered)],
    ['ended', details.ended && formatDate(details.ended)],
    ['channel', details.channel],
    [
      'country',
      details.countryCode &&
        (new Intl.DisplayNames(language, { type: 'region' }).of(details.countryCode) ?? null),
    ],
    [
      'schedule',
      [details.scheduleDays.map(formatDay).join(', '), time]
        .filter(Boolean)
        .join(', '),
    ],
    ['creators', details.creators.join(', ')],
  ]

  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {facts.map(
          ([label, value]) =>
            value && (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{t(`facts.${label}`)}</dt>
                <dd>{value}</dd>
              </div>
            ),
        )}
      </dl>
      {details.officialSite && (
        <Button asChild variant="outline" size="sm" className="self-start">
          <a href={details.officialSite} target="_blank" rel="noopener noreferrer">
            {t('officialSite')}
            <ExternalLink aria-hidden />
          </a>
        </Button>
      )}
      {details.cast.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">{t('cast')}</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {details.cast.map((member) => (
              <li key={member.key} className="flex items-center gap-2">
                <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
                  {member.photo ? (
                    <img src={member.photo} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <UserRound aria-hidden className="size-5 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0">
                  <p>{member.name}</p>
                  {member.character && (
                    <p className="text-muted-foreground">{member.character}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {details.seasons.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">{t('seasons')}</h3>
          <ul className="flex flex-col gap-1">
            {details.seasons.map((season) => (
              <li key={season.id}>
                {[
                  t('season', { number: season.number }),
                  season.episodes && t('episodes', { count: season.episodes }),
                  formatRange(season.premiered, season.ended, formatDate, (date) =>
                    t('until', { date }),
                  ),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
