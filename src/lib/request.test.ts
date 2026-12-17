import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import { within, withTimeout } from './request.ts'

test('a request is aborted by the timeout or by the caller', async () => {
  const slow = withTimeout(5)
  // AbortSignal.timeout does not keep Node alive by itself.
  const alive = setTimeout(() => {}, 1000)
  await once(slow, 'abort')
  clearTimeout(alive)
  assert.equal(slow.reason.name, 'TimeoutError')

  const caller = new AbortController()
  const cancelled = withTimeout(60_000, caller.signal)
  caller.abort()
  assert.equal(cancelled.aborted, true)
})

test('a slow promise is not waited for, but still completes', async () => {
  const slow = new Promise((resolve) => setTimeout(() => resolve('late'), 30))

  await assert.rejects(within(slow, 5))
  assert.equal(await slow, 'late')
  assert.equal(await within(slow, 5), 'late')
})

test('works without AbortSignal.any and with an already cancelled caller', () => {
  const any = AbortSignal.any
  Reflect.deleteProperty(AbortSignal, 'any')
  try {
    const caller = new AbortController()
    caller.abort()

    assert.equal(withTimeout(60_000, caller.signal).aborted, true)
    assert.equal(withTimeout(60_000, new AbortController().signal).aborted, false)
  } finally {
    AbortSignal.any = any
  }
})
