import { getSettings } from './settings'

export async function logWorkoutText(text: string) {
  const { webhookUrl } = getSettings()
  if (!webhookUrl) {
    throw new Error('No webhook URL set. Add one in Settings to log workouts.')
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: text.trim() }),
  })

  if (!res.ok) throw new Error(`Server responded ${res.status}`)
}
