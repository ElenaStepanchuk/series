import { readStorage, writeStorage } from '@/lib/storage'

export type Theme = 'light' | 'dark'

export const THEMES: readonly Theme[] = ['light', 'dark']

// The inline script in index.html reads the same key.
export const THEME_STORAGE_KEY = 'theme'

export function readStoredTheme(): Theme | null {
  const stored = readStorage(THEME_STORAGE_KEY)
  return THEMES.find((theme) => theme === stored) ?? null
}

export function saveTheme(theme: Theme) {
  writeStorage(THEME_STORAGE_KEY, theme)
}

export const systemThemeQuery = () =>
  window.matchMedia('(prefers-color-scheme: dark)')

export function getSystemTheme(): Theme {
  return systemThemeQuery().matches ? 'dark' : 'light'
}

/** The theme on screen. The inline script in index.html sets it before React starts. */
export function getAppliedTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}
