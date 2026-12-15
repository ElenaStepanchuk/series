import { useTranslation } from 'react-i18next'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { LANGUAGES } from '@/i18n'
import { prepareTranslator } from '@/lib/translator'

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label={t('language')}
      value={i18n.resolvedLanguage}
      onValueChange={(value) => {
        if (!value) return
        // Start inside the click so the browser may download the language model.
        if (value === 'uk') void prepareTranslator()
        void i18n.changeLanguage(value)
      }}
    >
      {LANGUAGES.map((lang) => (
        <ToggleGroupItem key={lang} value={lang} aria-label={lang === 'en' ? 'English' : 'Українська'}>
          {lang.toUpperCase()}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
