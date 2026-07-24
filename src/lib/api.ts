import type { WorkoutEntry } from './types'
import { getSettings } from './settings'

function authHeaders(): HeadersInit {
  const { notionToken, notionDatabaseId } = getSettings()
  const headers: Record<string, string> = {}
  if (notionToken) headers['x-notion-token'] = notionToken
  if (notionDatabaseId) headers['x-notion-database-id'] = notionDatabaseId
  return headers
}

export async function fetchWorkouts({ bust }: { bust?: boolean } = {}): Promise<WorkoutEntry[]> {
  const url = bust ? `/api/workouts?_t=${Date.now()}` : '/api/workouts'
  const res = await fetch(url, { headers: authHeaders() })
  if (!res.ok) throw new Error('Failed to fetch workouts')
  return res.json() as Promise<WorkoutEntry[]>
}

export async function deleteWorkout(id: string): Promise<void> {
  const res = await fetch(`/api/workouts/${id}`, { method: 'DELETE', headers: authHeaders() })
  if (!res.ok) throw new Error('Failed to delete workout')
}

export interface NewWorkout {
  exercise: string
  weight?: number | null
  reps?: number | null
  unit?: 'lb' | 'kg'
  location?: string
  date?: string
}

export async function createWorkout(entry: NewWorkout): Promise<void> {
  const res = await fetch('/api/workouts', {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  })
  if (!res.ok) {
    const message = await res.json().catch(() => null)
    throw new Error(message?.error ?? 'Failed to add workout')
  }
}
