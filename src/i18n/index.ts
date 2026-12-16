import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { readStorage, writeStorage } from '@/lib/storage'
import en from './locales/en.json'
import uk from './locales/uk.json'

const STORAGE_KEY = 'lang'
export const LANGUAGES = ['en', 'uk'] as const
export type Language = (typeof LANGUAGES)[number]

function readStoredLanguage(): Language {
  const stored = readStorage(STORAGE_KEY)
  return LANGUAGES.find((lang) => lang === stored) ?? 'en'
}

function applyLanguage(lang: string) {
  document.documentElement.lang = lang
  document.title = i18n.t('appTitle')
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, uk: { translation: uk } },
  lng: readStoredLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

applyLanguage(i18n.language)
i18n.on('languageChanged', (lang) => {
  writeStorage(STORAGE_KEY, lang)
  applyLanguage(lang)
})

export default i18n
