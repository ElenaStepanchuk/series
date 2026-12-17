import assert from 'node:assert/strict'
import test from 'node:test'
import {
  cyrillicOrNull,
  isOverviewPending,
  keepKnown,
  loadTrailer,
  pickUkrainianOverview,
  resolveUkrainianName,
} from './tmdbInfo.ts'

test('a failed video request does not throw and is marked as incomplete', async () => {
  const result = await loadTrailer(() => Promise.reject(new Error('429')))

  assert.deepEqual(result, { trailerUrl: null, incomplete: true })
})

test('the official trailer is picked', async () => {
  const video = { site: 'YouTube', type: 'Trailer', published_at: '2020-01-01' }
  const result = await loadTrailer(async () => [
    { ...video, key: 'fan', official: false },
    { ...video, key: 'official', official: true },
  ])

  assert.equal(result.trailerUrl, 'https://www.youtube.com/watch?v=official')
})

test('only the Ukrainian translation is used as the description', () => {
  const russian = { iso_639_1: 'ru', data: { overview: 'Описание.' } }

  assert.equal(pickUkrainianOverview([russian]), null)
  assert.equal(pickUkrainianOverview([{ iso_639_1: 'uk', data: { overview: '' } }]), null)
  assert.equal(
    pickUkrainianOverview([russian, { iso_639_1: 'uk', data: { overview: 'Опис.' } }]),
    'Опис.',
  )
})

test('a failed retry keeps the data of the previous lookup', () => {
  type Info = { ukrainianName: string | null; tmdbId: number | null; incomplete: boolean }
  const previous: Info = { ukrainianName: 'Назва', tmdbId: 7, incomplete: true }
  const failed: Info = { ukrainianName: null, tmdbId: null, incomplete: true }

  assert.deepEqual(keepKnown(previous, failed), previous)
  assert.deepEqual(keepKnown(null, failed), failed)
  const complete: Info = { ukrainianName: null, tmdbId: 7, incomplete: false }
  assert.deepEqual(keepKnown(previous, complete), complete)
})

test('a retry for the trailer does not hide a description that can be shown', () => {
  assert.equal(isOverviewPending(7, true, false), false)
  assert.equal(isOverviewPending(null, true, false), true)
  assert.equal(isOverviewPending(7, false, true), true)
})

test('a Cyrillic original title is not taken for a Ukrainian one', async () => {
  const show = { name: 'Метод', original_name: 'Метод', original_language: 'ru' }
  const russian = { iso_639_1: 'ru', data: { name: 'Метод' } }

  assert.equal((await resolveUkrainianName(show, async () => [russian])).ukrainianName, null)
  const translated = { iso_639_1: 'uk', data: { name: 'Метода' } }
  assert.equal((await resolveUkrainianName(show, async () => [translated])).ukrainianName, 'Метода')
})

test('a translated or Ukrainian title needs no extra request', async () => {
  const fail = () => Promise.reject(new Error('not expected'))
  const translated = { name: 'Під куполом', original_name: 'Under the Dome', original_language: 'en' }
  const original = { name: 'Спіймати', original_name: 'Спіймати', original_language: 'uk' }

  assert.equal((await resolveUkrainianName(translated, fail)).ukrainianName, 'Під куполом')
  assert.equal((await resolveUkrainianName(original, fail)).ukrainianName, 'Спіймати')
})

test('an empty translated name takes the original only if it is clearly Ukrainian', async () => {
  const translation = { iso_639_1: 'uk', data: { name: '' } }
  const resolve = async (name: string) => {
    const show = { name, original_name: name, original_language: 'ru' }
    return (await resolveUkrainianName(show, async () => [translation])).ukrainianName
  }

  assert.equal(await resolve('Свати і сусіди'), 'Свати і сусіди')
  assert.equal(await resolve('Мажор'), null)
})

test('an original title with non-Ukrainian letters is not taken as Ukrainian', async () => {
  const show = { name: 'Мы', original_name: 'Мы', original_language: 'ru' }
  const translation = { iso_639_1: 'uk', data: { name: '', overview: 'Опис.' } }

  assert.equal((await resolveUkrainianName(show, async () => [translation])).ukrainianName, null)
})

test('a search hit keeps its Cyrillic name for ranking', () => {
  assert.equal(cyrillicOrNull('Мажор'), 'Мажор')
  assert.equal(cyrillicOrNull('Under the Dome'), null)
})
