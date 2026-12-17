import assert from 'node:assert/strict'
import test from 'node:test'
import { formatRange, isEmptyDetails, toShowDetails } from './details.ts'

test('missing, null and empty values are dropped', () => {
  const details = toShowDetails({
    status: '',
    type: null,
    rating: { average: null },
    runtime: null,
    averageRuntime: 45,
    premiered: '',
    network: null,
    webChannel: { name: 'Netflix', country: null },
    schedule: { time: '', days: [] },
    _embedded: {
      cast: [
        { person: { id: 1, name: null, image: null }, character: null },
        { person: { id: 2, name: 'Jane Doe', image: null }, character: { id: 3, name: '' } },
      ],
      crew: [{ type: 'Creator', person: { name: '' } }],
      seasons: [{ id: 5, number: 1, episodeOrder: null, premiereDate: null, endDate: '' }],
    },
  })

  assert.equal(details.status, null)
  assert.equal(details.rating, null)
  assert.equal(details.runtime, 45)
  assert.equal(details.premiered, null)
  assert.equal(details.channel, 'Netflix')
  assert.equal(details.countryCode, null)
  assert.equal(details.scheduleTime, null)
  assert.deepEqual(details.creators, [])
  assert.deepEqual(details.cast, [{ key: '2-3', name: 'Jane Doe', character: null, photo: null }])
  assert.deepEqual(details.seasons, [
    { id: 5, number: 1, episodes: null, premiered: null, ended: null },
  ])
})

test('a show without any data is empty', () => {
  assert.equal(isEmptyDetails(toShowDetails({})), true)
  assert.equal(isEmptyDetails(toShowDetails({ status: 'Ended' })), false)
})

test('a link that is not http(s) is dropped', () => {
  assert.equal(toShowDetails({ officialSite: 'javascript:alert(1)' }).officialSite, null)
  assert.equal(
    toShowDetails({ officialSite: 'https://example.com/' }).officialSite,
    'https://example.com/',
  )
})

test('a range with only one known date still shows it', () => {
  const format = (date: string) => date
  const until = (date: string) => `until ${date}`

  assert.equal(formatRange(null, '2020-05-01', format, until), 'until 2020-05-01')
  assert.equal(formatRange('2020-01-01', null, format, until), '2020-01-01')
  assert.equal(formatRange(null, null, format, until), null)
})

test('a season that starts and ends on one day shows the date once', () => {
  const format = (date: string) => date

  assert.equal(formatRange('2023-01-05', '2023-01-05', format, format), '2023-01-05')
})

test('the time zone of the channel is kept only if it is valid', () => {
  const network = (timezone: string) => ({ name: 'X', country: { code: 'US', timezone } })

  assert.equal(
    toShowDetails({ network: network('America/New_York') }).timezone,
    'America/New_York',
  )
  assert.equal(toShowDetails({ network: network('Nowhere/Nothing') }).timezone, null)
})

test('a time zone without anything else is still an empty result', () => {
  const network = { name: '', country: { code: '', timezone: 'America/New_York' } }

  assert.equal(isEmptyDetails(toShowDetails({ network })), true)
})

test('a repeated actor and character pair is listed once', () => {
  const member = { person: { id: 1, name: 'Jane', image: null }, character: { id: 2, name: 'X' } }

  assert.equal(toShowDetails({ _embedded: { cast: [member, member] } }).cast.length, 1)
})
