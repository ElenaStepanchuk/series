import assert from 'node:assert/strict'
import test from 'node:test'
import { translateToUkrainian } from './translator.ts'

test('paragraphs are translated one by one and stay separate', async () => {
  Object.assign(globalThis, {
    Translator: {
      availability: async () => 'available',
      create: async () => ({ translate: async (text: string) => `[${text.replace('\n', ' ')}]` }),
    },
  })

  assert.equal(await translateToUkrainian('First.\nSecond.'), '[First.]\n[Second.]')
})
