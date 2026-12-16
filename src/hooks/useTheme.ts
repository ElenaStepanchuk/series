import { useEffect, useState } from 'react'
import {
  applyTheme,
  getAppliedTheme,
  getSystemTheme,
  readStoredTheme,
  saveTheme,
  systemThemeQuery,
  THEME_STORAGE_KEY,
  THEMES,
  type Theme,
} from '@/lib/theme'

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(getAppliedTheme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    const query = systemThemeQuery()
    // Follow the system theme only until the user picks one by hand.
    const onSystemChange = () => {
      if (readStoredTheme() === null) setThemeState(getSystemTheme())
    }
    // A choice made in another tab. `key` is null when the whole storage was cleared.
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        // The event carries the other tab's value, even if this tab holds an unsaved one.
        setThemeState(THEMES.find((item) => item === event.newValue) ?? getSystemTheme())
      }
    }
    query.addEventListener('change', onSystemChange)
    window.addEventListener('storage', onStorage)
    return () => {
      query.removeEventListener('change', onSystemChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const setTheme = (next: Theme) => {
    saveTheme(next)
    setThemeState(next)
  }

  return { theme, setTheme }
}
