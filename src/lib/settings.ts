export interface GradusSettings {
  notionToken: string
  notionDatabaseId: string
  webhookUrl: string
}

const STORAGE_KEY = 'gradus-settings'
const CHANGE_EVENT = 'gradus-settings-changed'

const EMPTY: GradusSettings = {
  notionToken: '',
  notionDatabaseId: '',
  webhookUrl: '',
}

/**
 * Accepts a raw Notion database id or a full Notion URL and returns the bare
 * 32-character id (no dashes). Returns the trimmed input if nothing matches so
 * we never silently drop a value the user typed.
 */
export function normalizeDatabaseId(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''
  // Grab the last run of 32 hex characters (handles URLs like
  // https://www.notion.so/workspace/My-DB-<32hex>?v=<32hex>).
  const matches = trimmed.replace(/-/g, '').match(/[0-9a-fA-F]{32}/g)
  if (matches && matches.length > 0) return matches[0].toLowerCase()
  return trimmed
}

export function getSettings(): GradusSettings {
  if (typeof window === 'undefined') return { ...EMPTY }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...EMPTY }
    const parsed = JSON.parse(raw) as Partial<GradusSettings>
    return {
      notionToken: (parsed.notionToken ?? '').trim(),
      notionDatabaseId: normalizeDatabaseId(parsed.notionDatabaseId ?? ''),
      webhookUrl: (parsed.webhookUrl ?? '').trim(),
    }
  } catch {
    return { ...EMPTY }
  }
}

export function saveSettings(settings: GradusSettings): void {
  if (typeof window === 'undefined') return
  const normalized: GradusSettings = {
    notionToken: settings.notionToken.trim(),
    notionDatabaseId: normalizeDatabaseId(settings.notionDatabaseId),
    webhookUrl: settings.webhookUrl.trim(),
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function clearSettings(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/**
 * The app can read workouts as soon as a Notion token + database id exist.
 * The webhook is only needed to log new workouts, so it is not required here.
 */
export function isConfigured(settings: GradusSettings = getSettings()): boolean {
  return Boolean(settings.notionToken && settings.notionDatabaseId)
}

/** Subscribe to settings changes (from this tab or another tab). */
export function onSettingsChange(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(CHANGE_EVENT, handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}
