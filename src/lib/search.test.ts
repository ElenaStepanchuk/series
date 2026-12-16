import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchTier, rankByName, searchState, withShownNames } from './search.ts'

interface Item {
  name: string
  genres: string[]
}

const item = (name: string, ...genres: string[]): Item => ({ name, genres })
const getName = (entry: Item) => entry.name
const getGenres = (entry: Item) => entry.genres
const names = (entries: Item[]) => entries.map(getName)

test('matchTier ranks exact, prefix, word prefix and substring matches', () => {
  assert.equal(matchTier('Lost', 'lost'), 0)
  assert.equal(matchTier('Lost Girl', 'lost'), 1)
  assert.equal(matchTier('Get Lost', 'lost'), 2)
  assert.equal(matchTier('Ghostlost', 'lost'), 3)
  assert.equal(matchTier('Dark', 'lost'), null)
})

test('matchTier ignores case and outer spaces, and rejects an empty query', () => {
  assert.equal(matchTier('Гра престолів', '  ГРА '), 1)
  assert.equal(matchTier('Lost', '   '), null)
})

test('rankByName orders by match quality, then alphabetically', () => {
  const items = [item('Get Lost'), item('Lost Girl'), item('Dark'), item('Lost'), item('Lost Army')]
  assert.deepEqual(names(rankByName(items, 'lost', getName)), [
    'Lost',
    'Lost Army',
    'Lost Girl',
    'Get Lost',
  ])
})

test('rankByName puts genre-only matches after every name match', () => {
  const items = [item('Alpha', 'Drama'), item('Zed Drama Club')]
  assert.deepEqual(names(rankByName(items, 'drama', getName, getGenres)), [
    'Zed Drama Club',
    'Alpha',
  ])
})

test('a genre matches by the start of a word only', () => {
  const items = [item('One', 'Science-Fiction'), item('Two', 'Drama')]
  assert.deepEqual(names(rankByName(items, 'fict', getName, getGenres)), ['One'])
  assert.deepEqual(names(rankByName(items, 'ama', getName, getGenres)), [])
})

test('a genre written with spaces or as "sci-fi" is found', () => {
  const items = [item('One', 'Science-Fiction'), item('Two', 'Drama')]
  for (const query of ['science fiction', 'Science-Fiction', 'sci-fi', 'sci fi']) {
    assert.deepEqual(names(rankByName(items, query, getName, getGenres)), ['One'], query)
  }
})

test('genre matches sort by the name the card shows', async () => {
  const shows = [item('Alpha', 'Drama'), item('Beta', 'Drama')]
  const ukrainian: Record<string, string> = { Alpha: 'Яблуко', Beta: 'Абрикос' }
  const entries = await withShownNames(shows, async (show) => ukrainian[show.name] ?? null, 1)
  const ranked = rankByName(
    entries,
    'drama',
    (entry) => entry.name,
    (entry) => entry.show.genres,
  )
  assert.deepEqual(
    ranked.map((entry) => entry.name),
    ['Абрикос', 'Яблуко'],
  )
})

test('a show without a looked-up name keeps its own', async () => {
  const [entry] = await withShownNames([item('Gamma')], async () => null)
  assert.equal(entry.name, 'Gamma')
})

test('an empty result waits for the catalog and reports its error', () => {
  const base = { ready: true, found: 0, stale: false, catalogLoading: false, catalogError: null }
  const error = new Error('offline')
  assert.deepEqual(searchState(base), { loading: false, error: null })
  assert.deepEqual(searchState({ ...base, catalogLoading: true }), { loading: true, error: null })
  assert.deepEqual(searchState({ ...base, stale: true }), { loading: true, error: null })
  assert.deepEqual(searchState({ ...base, catalogError: error }), { loading: false, error })
  assert.deepEqual(searchState({ ...base, found: 2, catalogError: error }), {
    loading: false,
    error: null,
  })
})
