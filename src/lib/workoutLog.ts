const WEBHOOK_URL = (import.meta.env.VITE_WEBHOOK_URL as string) ?? 'https://n8n.benjaminng.ca/webhook/workout-log'

export async function logWorkoutText(text: string) {
  const res = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: text.trim() }),
  })

  if (!res.ok) throw new Error(`Server responded ${res.status}`)
}
