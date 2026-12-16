import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? ''

/** Runs the inline theme script of index.html and tells whether it chose the dark theme. */
function boot(getItem: () => string | null, systemDark: boolean): boolean {
  let dark = false
  runInNewContext(script, {
    localStorage: { getItem },
    window: { matchMedia: () => ({ matches: systemDark }) },
    document: {
      documentElement: {
        style: {},
        classList: { toggle: (_name: string, force: boolean) => (dark = force) },
      },
    },
  })
  return dark
}

test('a stored choice wins over the system theme', () => {
  assert.equal(boot(() => 'dark', false), true)
  assert.equal(boot(() => 'light', true), false)
})

test('no choice or an unknown value follows the system theme', () => {
  for (const stored of [null, '', 'Dark', 'foo']) {
    assert.equal(boot(() => stored, true), true, String(stored))
    assert.equal(boot(() => stored, false), false, String(stored))
  }
})

test('blocked storage follows the system theme', () => {
  const blocked = () => {
    throw new Error('SecurityError')
  }
  assert.equal(boot(blocked, true), true)
})
