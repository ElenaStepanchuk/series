import type { RawShowDetails } from '../types/show.ts'

const MAX_CAST = 10
const DATE = /^\d{4}-\d{2}-\d{2}$/

export interface CastMember {
  key: string
  name: string
  character: string | null
  photo: string | null
}

export interface Season {
  id: number
  number: number
  episodes: number | null
  premiered: string | null
  ended: string | null
}

/** Show details with only the filled values: missing ones are null or an empty list. */
export interface ShowDetails {
  status: string | null
  type: string | null
  language: string | null
  genres: string[]
  rating: number | null
  runtime: number | null
  premiered: string | null
  ended: string | null
  channel: string | null
  countryCode: string | null
  scheduleDays: string[]
  scheduleTime: string | null
  /** IANA zone of the channel: the schedule is given in it. */
  timezone: string | null
  officialSite: string | null
  cast: CastMember[]
  creators: string[]
  seasons: Season[]
}

function text(value: string | null | undefined): string | null {
  return value?.trim() || null
}

function positive(value: number | null | undefined): number | null {
  return value && value > 0 ? value : null
}

function date(value: string | null | undefined): string | null {
  return value && DATE.test(value) && !Number.isNaN(Date.parse(value)) ? value : null
}

function webUrl(value: string | null | undefined): string | null {
  return value && /^https?:\/\//i.test(value) ? value : null
}

function filled(values: (string | null | undefined)[]): string[] {
  return values.map(text).filter((value) => value !== null)
}

function timeZone(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
    return value
  } catch {
    return null
  }
}

export function toShowDetails(raw: RawShowDetails): ShowDetails {
  const channel = raw.network ?? raw.webChannel
  const countryCode = text(channel?.country?.code)
  const embedded = raw._embedded

  const cast: CastMember[] = []
  for (const { person, character } of embedded?.cast ?? []) {
    const name = text(person.name)
    const key = `${person.id}-${character?.id ?? 0}`
    if (!name || cast.some((member) => member.key === key)) continue
    cast.push({
      key,
      name,
      character: text(character?.name),
      photo: webUrl(person.image?.medium),
    })
    if (cast.length === MAX_CAST) break
  }

  const seasons: Season[] = []
  for (const season of embedded?.seasons ?? []) {
    const number = positive(season.number)
    if (number === null) continue
    seasons.push({
      id: season.id,
      number,
      episodes: positive(season.episodeOrder),
      premiered: date(season.premiereDate),
      ended: date(season.endDate),
    })
  }

  const creators = (embedded?.crew ?? [])
    .filter((member) => member.type === 'Creator')
    .map((member) => member.person.name)

  return {
    status: text(raw.status),
    type: text(raw.type),
    language: text(raw.language),
    genres: filled(raw.genres ?? []),
    rating: positive(raw.rating?.average),
    runtime: positive(raw.runtime) ?? positive(raw.averageRuntime),
    premiered: date(raw.premiered),
    ended: date(raw.ended),
    channel: text(channel?.name),
    countryCode: countryCode && /^[A-Z]{2}$/.test(countryCode) ? countryCode : null,
    scheduleDays: filled(raw.schedule?.days ?? []),
    scheduleTime: text(raw.schedule?.time),
    timezone: timeZone(channel?.country?.timezone),
    officialSite: webUrl(raw.officialSite),
    cast,
    creators: [...new Set(filled(creators))],
    seasons,
  }
}

/** "from – to", or whichever single date is known. Null if neither is. */
export function formatRange(
  from: string | null,
  to: string | null,
  format: (date: string) => string,
  until: (date: string) => string,
): string | null {
  if (from && to && from !== to) return `${format(from)} – ${format(to)}`
  if (from) return format(from)
  return to ? until(format(to)) : null
}

export function isEmptyDetails(details: ShowDetails): boolean {
  // The time zone is only shown next to a time, so alone it is not information.
  return Object.entries(details).every(
    ([key, value]) =>
      key === 'timezone' || (Array.isArray(value) ? value.length === 0 : value === null),
  )
}
