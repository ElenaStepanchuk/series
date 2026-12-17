/** Puts line breaks around every block, so that `textContent` does not glue blocks together. */
export function separateBlocks(html: string): string {
  return html
    .replace(/[\r\n]+/g, ' ')
    .replace(/<\/(p|div|ul|ol|li|h[1-6])\s*>|<br\s*\/?>/gi, '$&\n')
    .replace(/<(p|div|ul|ol|li|h[1-6])\b/gi, '\n$&')
}

/** Non-empty trimmed lines of a text. */
export function toLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}
