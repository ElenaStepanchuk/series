export interface Show {
  id: number
  name: string
  premiered: string | null
  summary: string | null
  /** English TVMaze genre names, e.g. "Drama". */
  genres: string[]
  officialSite: string | null
  externals: { imdb: string | null; thetvdb: number | null }
  image: { medium: string; original: string } | null
}

interface TvmazeChannel {
  name: string | null
  country: { code: string | null; timezone?: string | null } | null
}

/** `/shows/{id}` with embedded cast, crew and seasons. Any field may be missing or empty. */
export interface RawShowDetails {
  status?: string | null
  type?: string | null
  language?: string | null
  genres?: string[] | null
  rating?: { average: number | null } | null
  runtime?: number | null
  averageRuntime?: number | null
  premiered?: string | null
  ended?: string | null
  officialSite?: string | null
  network?: TvmazeChannel | null
  webChannel?: TvmazeChannel | null
  schedule?: { time: string | null; days: string[] | null } | null
  _embedded?: {
    cast?: {
      person: { id: number; name: string | null; image: { medium: string | null } | null }
      character: { id: number; name: string | null } | null
    }[]
    crew?: { type: string | null; person: { name: string | null } }[]
    seasons?: {
      id: number
      number: number | null
      episodeOrder: number | null
      premiereDate: string | null
      endDate: string | null
    }[]
  }
}
