import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { translateToUkrainian } from '@/lib/translator'

/**
 * While the UI is Ukrainian, returns `text` translated to Ukrainian and whether the
 * translation is still in progress. Falls back to the original if translation fails.
 */
export function useTranslatedText(text: string): { text: string; translating: boolean } {
  const { i18n } = useTranslation()
  const isUkrainian = i18n.resolvedLanguage === 'uk'
  const [result, setResult] = useState<{ source: string; translated: string | null } | null>(null)

  useEffect(() => {
    if (!isUkrainian || !text) return
    let cancelled = false
    void translateToUkrainian(text).then((translated) => {
      if (!cancelled) setResult({ source: text, translated })
    })
    return () => {
      cancelled = true
    }
  }, [isUkrainian, text])

  const finished = result?.source === text
  return {
    text: isUkrainian && finished && result.translated ? result.translated : text,
    translating: isUkrainian && Boolean(text) && !finished,
  }
}
