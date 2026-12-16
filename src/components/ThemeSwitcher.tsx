import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useTheme } from '@/hooks/useTheme'
import { THEMES } from '@/lib/theme'

export function ThemeSwitcher() {
  const { t } = useTranslation()
  const { theme, setTheme } = useTheme()
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label={t('theme')}
      value={theme}
      onValueChange={(value) => {
        const next = THEMES.find((item) => item === value)
        if (next) setTheme(next)
      }}
    >
      <ToggleGroupItem value="light" aria-label={t('themeLight')}>
        <Sun />
      </ToggleGroupItem>
      <ToggleGroupItem value="dark" aria-label={t('themeDark')}>
        <Moon />
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
