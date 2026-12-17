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

interface LanguagePair {
  sourceLanguage: string
  targetLanguage: string
}

function createTranslation(languagePair: LanguagePair) {
  const cache = new Map<string, string>()
  let translatorPromise: Promise<BrowserTranslator | null> | null = null

  /**
   * Creates the translator once. Call it from a click handler:
   * the browser may need a user gesture to download the language model.
   * Resolves to null if the browser has no Translator API or no model for this pair.
   */
  function prepare(): Promise<BrowserTranslator | null> {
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

  async function translate(text: string): Promise<string | null> {
    const cached = cache.get(text)
    if (cached !== undefined) return cached
    const translator = await prepare()
    if (!translator) return null
    try {
      // Line by line: the translator does not promise to keep line breaks.
      const lines = await Promise.all(text.split('\n').map((line) => translator.translate(line)))
      const translated = lines.join('\n')
      cache.set(text, translated)
      return translated
    } catch {
      return null
    }
  }

  return { prepare, translate }
}

const toUkrainian = createTranslation({ sourceLanguage: 'en', targetLanguage: 'uk' })
const toEnglish = createTranslation({ sourceLanguage: 'uk', targetLanguage: 'en' })

/**
 * Creates the English to Ukrainian translator, and the Ukrainian to English one
 * that search uses. Call it from a click handler.
 */
export function prepareTranslator(): Promise<BrowserTranslator | null> {
  void toEnglish.prepare()
  return toUkrainian.prepare()
}

/** Translates English text to Ukrainian, or returns null if translation is not possible. */
export const translateToUkrainian = toUkrainian.translate

/** Translates Ukrainian text to English, or returns null if translation is not possible. */
export const translateToEnglish = toEnglish.translate
