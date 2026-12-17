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
