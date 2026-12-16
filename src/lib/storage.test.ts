import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readStorage, writeStorage } from './storage.ts'

test('blocked storage does not throw and keeps the value in memory', () => {
  const blocked = () => {
    throw new Error('SecurityError')
  }
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: blocked, setItem: blocked },
  })

  assert.equal(readStorage('theme'), null)
  writeStorage('theme', 'dark')
  assert.equal(readStorage('theme'), 'dark')
})

test('a failed write wins over the older stored value', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => 'light',
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    },
  })

  writeStorage('mode', 'dark')
  assert.equal(readStorage('mode'), 'dark')
})
