export interface Show {
  id: number
  name: string
  premiered: string | null
  summary: string | null
  /** English TVMaze genre names, e.g. "Drama". */
  genres: string[]
  officialSite: string | null
  externals: { imdb: string | null }
  image: { medium: string; original: string } | null
}
