// Minimal typings for the browser Translator API (Chrome 138+, Edge), not yet in lib.dom.
interface BrowserTranslator {
  translate(text: string): Promise<string>
}
interface TranslatorStatic {
  availability(options: {
    sourceLanguage: string
    targetLanguage: string
  }): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>
  create(options: {
    sourceLanguage: string
    targetLanguage: string
  }): Promise<BrowserTranslator>
}

const languagePair = { sourceLanguage: 'en', targetLanguage: 'uk' }
const cache = new Map<string, string>()
let translatorPromise: Promise<BrowserTranslator | null> | null = null

/**
 * Creates the English to Ukrainian translator once. Call it from a click handler:
 * the browser may need a user gesture to download the language model.
 * Resolves to null if the browser has no Translator API or no model for this pair.
 */
export function prepareTranslator(): Promise<BrowserTranslator | null> {
  translatorPromise ??= (async () => {
    const api = (globalThis as { Translator?: TranslatorStatic }).Translator
    if (!api) return null
    try {
      if ((await api.availability(languagePair)) === 'unavailable') return null
      return await api.create(languagePair)
    } catch {
      return null
    }
  })().then((translator) => {
    // Allow a later retry if it failed (for example the download needed a gesture).
    if (!translator) translatorPromise = null
    return translator
  })
  return translatorPromise
}

/** Translates English text to Ukrainian, or returns null if translation is not possible. */
export async function translateToUkrainian(text: string): Promise<string | null> {
  const cached = cache.get(text)
  if (cached !== undefined) return cached
  const translator = await prepareTranslator()
  if (!translator) return null
  try {
    const translated = await translator.translate(text)
    cache.set(text, translated)
    return translated
  } catch {
    return null
  }
}
