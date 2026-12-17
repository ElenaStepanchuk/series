import assert from 'node:assert/strict'
import test from 'node:test'
import { separateBlocks, toLines } from './html.ts'

test('blocks of a description stay separate lines', () => {
  const html = '<p>First part.</p><p>Second part.<br/>Third.</p>'
  const text = separateBlocks(html).replace(/<[^>]*>/g, '')

  assert.deepEqual(toLines(text), ['First part.', 'Second part.', 'Third.'])
})

test('a line break inside the HTML source does not split a paragraph', () => {
  const text = separateBlocks('<p>A story about\r\na family.</p>').replace(/<[^>]*>/g, '')

  assert.deepEqual(toLines(text), ['A story about a family.'])
})

test('text around a list is not glued to its items', () => {
  const text = separateBlocks('Intro<ul><li>One</li></ul>Outro').replace(/<[^>]*>/g, '')

  assert.deepEqual(toLines(text), ['Intro', 'One', 'Outro'])
})
