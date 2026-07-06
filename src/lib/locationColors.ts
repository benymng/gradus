import type { WorkoutEntry } from './types'

const PALETTE_SIZE = 6

/**
 * Builds a stable location → color lookup from the full workout list so a
 * location keeps the same color on every page (badges, chips, chart lines).
 */
export function makeLocationColor(workouts: WorkoutEntry[]): (location: string) => string {
  const known = Array.from(
    new Set(
      workouts
        .map((w) => w.location?.trim())
        .filter((location): location is string => Boolean(location)),
    ),
  ).sort((a, b) => a.localeCompare(b))

  const colors = new Map(
    known.map((location, i) => [location.toLowerCase(), `var(--loc-${(i % PALETTE_SIZE) + 1})`]),
  )

  return (location: string) => colors.get(location.trim().toLowerCase()) ?? 'var(--subtle-label)'
}
