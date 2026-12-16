// localStorage throws when the browser blocks storage (privacy settings, sandboxed iframes).
// A write can also fail on its own (full quota) while reads still work. In both cases the value
// is kept in memory, so a choice still holds until the page is reloaded.
const memory = new Map<string, string>()

export function readStorage(key: string): string | null {
  // Only values that could not be stored are in memory: they are newer than the stored ones.
  const unsaved = memory.get(key)
  if (unsaved !== undefined) return unsaved
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
    memory.delete(key)
  } catch {
    memory.set(key, value)
  }
}
