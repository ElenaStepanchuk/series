export interface TmdbVideo {
  key: string
  site: string
  type: string
  official: boolean
  published_at: string
}

export interface TmdbTranslation {
  iso_639_1: string
  data: { name?: string | null; overview?: string | null }
}

export interface TmdbTitle {
  name: string
  original_name: string
  original_language: string
}

const CYRILLIC = /[\u0400-\u04FF]/
// і, ї, є, ґ are Ukrainian letters; ё, ъ, ы, э never are.
const UKRAINIAN_LETTERS = /[іїєґ]/i
const NOT_UKRAINIAN = /[ёъыэ]/i

/** A name from a TMDB answer in Cyrillic, or null. It may be in another Cyrillic language. */
export function cyrillicOrNull(name: string): string | null {
  return CYRILLIC.test(name) ? name : null
}

/**
 * The Ukrainian title of a TMDB show, or null. Without one TMDB answers with the original title,
 * which may be Cyrillic too (Russian, Bulgarian…). Only then are the translations loaded and the
 * one marked as Ukrainian used. Its name may be empty: the original is taken then only if its
 * letters show that it is Ukrainian.
 */
export async function resolveUkrainianName(
  show: TmdbTitle,
  loadTranslations: () => Promise<TmdbTranslation[]>,
): Promise<{ ukrainianName: string | null; incomplete: boolean }> {
  if (!CYRILLIC.test(show.name)) return { ukrainianName: null, incomplete: false }
  if (show.original_language === 'uk' || show.name !== show.original_name) {
    return { ukrainianName: show.name, incomplete: false }
  }
  try {
    const translations = await loadTranslations()
    const ukrainian = translations.find((translation) => translation.iso_639_1 === 'uk')
    const sameAsOriginal =
      UKRAINIAN_LETTERS.test(show.name) && !NOT_UKRAINIAN.test(show.name) ? show.name : null
    const ukrainianName = ukrainian ? ukrainian.data.name?.trim() || sameAsOriginal : null
    return { ukrainianName, incomplete: false }
  } catch {
    return { ukrainianName: null, incomplete: true }
  }
}

/**
 * The newest official YouTube trailer. A failed request does not throw, so that the other
 * data of the show is kept: `incomplete` tells the caller to ask again later.
 */
export async function loadTrailer(
  loadVideos: () => Promise<TmdbVideo[]>,
): Promise<{ trailerUrl: string | null; incomplete: boolean }> {
  let videos: TmdbVideo[]
  try {
    videos = await loadVideos()
  } catch {
    return { trailerUrl: null, incomplete: true }
  }
  const trailer = videos
    .filter((video) => video.site === 'YouTube' && video.type === 'Trailer')
    .sort(
      (a, b) =>
        Number(b.official) - Number(a.official) || b.published_at.localeCompare(a.published_at),
    )[0]
  return {
    trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
    incomplete: false,
  }
}

/**
 * The result of a repeated lookup: if it is incomplete, the fields it could not get
 * are taken from the previous result, so that known data does not disappear.
 */
export function keepKnown<T extends { incomplete?: boolean }>(previous: T | null, next: T): T {
  if (!previous || !next.incomplete) return next
  const got = Object.fromEntries(Object.entries(next).filter(([, value]) => value !== null))
  return { ...previous, ...got }
}

/**
 * True while the Ukrainian description may still arrive. A repeated lookup of a show whose
 * TMDB id is already known does not count: it only asks for what is missing.
 */
export function isOverviewPending(
  tmdbId: number | null,
  lookupLoading: boolean,
  overviewLoading: boolean,
): boolean {
  return (tmdbId === null && lookupLoading) || overviewLoading
}

/** The description from the translation marked as Ukrainian. Other languages are never used. */
export function pickUkrainianOverview(translations: TmdbTranslation[]): string | null {
  const ukrainian = translations.find((translation) => translation.iso_639_1 === 'uk')
  return ukrainian?.data.overview?.trim() || null
}

/** What identifies a TVMaze show for TMDB. */
export interface TmdbLookup {
  imdb: string | null
  tvdb: number | null
  name: string
  /** Year of the premiere: a search by name needs it. */
  year: string | null
}

/**
 * The key of a TMDB lookup of a show, or null if there is nothing to look up by. The id is tried
 * first (IMDb, then TheTVDB). Many new shows have neither, then the name and the year are used.
 */
export function lookupKeyOf(show: {
  name: string
  premiered: string | null
  externals: { imdb: string | null; thetvdb?: number | null }
}): string | null {
  const lookup: TmdbLookup = {
    imdb: show.externals.imdb || null,
    tvdb: show.externals.thetvdb ?? null,
    name: show.name,
    year: show.premiered?.slice(0, 4) || null,
  }
  return lookup.imdb || lookup.tvdb || lookup.year ? JSON.stringify(lookup) : null
}

export interface ShowFinders<T> {
  byImdb: (imdb: string) => Promise<T | undefined>
  byTvdb: (tvdb: number) => Promise<T | undefined>
  byName: (name: string, year: string) => Promise<T | null | undefined>
}

/**
 * Finds a show: by the IMDb id, then the TheTVDB id, then the name and the year. A step that
 * fails does not stop the next ones. If nothing is found and a step failed, the result is
 * `incomplete`: the show may be there, so "not found" must not be cached. A cancelled request is
 * rethrown.
 */
export async function findShow<T>(
  lookup: TmdbLookup,
  finders: ShowFinders<T>,
  signal?: AbortSignal,
): Promise<{ show: T | null; incomplete: boolean }> {
  let failed = false
  const attempt = async <R>(step: () => Promise<R>): Promise<R | undefined> => {
    try {
      return await step()
    } catch (error) {
      if (signal?.aborted) throw error
      failed = true
      return undefined
    }
  }
  const { imdb, tvdb, name, year } = lookup
  let show: T | null | undefined
  if (imdb) show = await attempt(() => finders.byImdb(imdb))
  if (!show && tvdb) show = await attempt(() => finders.byTvdb(tvdb))
  if (!show && year) show = await attempt(() => finders.byName(name, year))
  return show ? { show, incomplete: false } : { show: null, incomplete: failed }
}

const normalized = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/**
 * The TMDB show that is certainly the same as the TVMaze one: its title or original title is
 * the same and it premiered in the same year. A different show with a similar name is not taken.
 */
export function matchByName<T extends { name: string; original_name: string; first_air_date?: string }>(
  hits: T[],
  name: string,
  year: string,
): T | null {
  const wanted = normalized(name)
  if (!wanted) return null
  return (
    hits.find(
      (hit) =>
        hit.first_air_date?.slice(0, 4) === year &&
        [hit.name, hit.original_name].some((title) => normalized(title) === wanted),
    ) ?? null
  )
}
