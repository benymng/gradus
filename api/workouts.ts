import { Client } from '@notionhq/client'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { PageObjectResponse } from '@notionhq/client/build/src/api-endpoints.js'

type NotionProperty = PageObjectResponse['properties'][string]

function getLocation(props: PageObjectResponse['properties']) {
  const prop = props.Location ?? props.location
  if (!prop) return null

  return getPropertyText(prop)
}

function getPropertyText(prop: NotionProperty) {
  switch (prop.type) {
    case 'rich_text':
      return prop.rich_text.map((text) => text.plain_text).join('').trim() || null
    case 'select':
      return prop.select?.name ?? null
    case 'multi_select':
      return prop.multi_select.map((option) => option.name).join(', ') || null
    case 'title':
      return prop.title.map((text) => text.plain_text).join('').trim() || null
    case 'url':
      return prop.url?.trim() || null
    case 'email':
      return prop.email?.trim() || null
    case 'phone_number':
      return prop.phone_number?.trim() || null
    default:
      return null
  }
}

function headerValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0]
  return value
}

/**
 * Reads a JSON body in both Vercel (req.body is pre-parsed) and the Vite dev
 * middleware (req is a raw Node stream with no parsed body).
 */
async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') return req.body as Record<string, unknown>
  if (typeof req.body === 'string' && req.body.length > 0) {
    try {
      return JSON.parse(req.body) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  const chunks: Buffer[] = []
  for await (const chunk of req as unknown as AsyncIterable<Buffer>) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, unknown>
  } catch {
    return {}
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = headerValue(req.headers?.['x-notion-token']) ?? process.env.NOTION_TOKEN
  const databaseId =
    headerValue(req.headers?.['x-notion-database-id']) ?? process.env.NOTION_DATABASE_ID

  if (!token) return res.status(400).json({ error: 'Notion token not configured' })
  if (!databaseId) return res.status(400).json({ error: 'Notion database not configured' })

  const notion = new Client({ auth: token })

  if (req.method === 'POST') {
    return createWorkout(req, res, notion, databaseId)
  }

  try {
    const allPages: PageObjectResponse[] = []
    let cursor: string | undefined

    do {
      const response = await notion.databases.query({
        database_id: databaseId,
        sorts: [{ property: 'Date', direction: 'descending' }],
        page_size: 100,
        ...(cursor ? { start_cursor: cursor } : {}),
      })
      allPages.push(...(response.results as PageObjectResponse[]))
      cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined
    } while (cursor)

    const entries = allPages.map((page) => {
      const props = page.properties
      return {
        id: page.id,
        name:
          props.Name?.type === 'title' ? (props.Name.title[0]?.plain_text ?? '') : '',
        date:
          props.Date?.type === 'date' ? (props.Date.date?.start ?? null) : null,
        weight:
          props.Weight?.type === 'number' ? props.Weight.number : null,
        reps:
          props.Reps?.type === 'number' ? props.Reps.number : null,
        unit:
          props.Unit?.type === 'select' ? (props.Unit.select?.name ?? null) : null,
        volume:
          props.Volume?.type === 'formula' && props.Volume.formula.type === 'number'
            ? props.Volume.formula.number
            : null,
        location: getLocation(props),
        notes:
          props.Notes?.type === 'rich_text' ? (props.Notes.rich_text[0]?.plain_text ?? null) : null,
      }
    })

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=60')
    return res.json(entries)
  } catch (err) {
    console.error('Notion API error:', err)
    return res.status(500).json({ error: 'Failed to fetch workouts' })
  }
}

async function createWorkout(
  req: VercelRequest,
  res: VercelResponse,
  notion: Client,
  databaseId: string,
) {
  const body = await readJsonBody(req)

  const exercise = typeof body.exercise === 'string' ? body.exercise.trim() : ''
  if (!exercise) return res.status(400).json({ error: 'Exercise name is required' })

  const weight = toNumber(body.weight)
  const reps = toNumber(body.reps)
  const unit = body.unit === 'kg' ? 'kg' : 'lb'
  const location = typeof body.location === 'string' ? body.location.trim() : ''
  const rawDate = typeof body.date === 'string' ? body.date.trim() : ''
  // A plain YYYY-MM-DD is stored as a date-only value so Notion shows that exact
  // calendar day in every timezone. Converting it to a UTC timestamp would shift
  // it to the previous day for anyone behind UTC.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : rawDate
    ? new Date(rawDate).toISOString()
    : new Date().toISOString().slice(0, 10)

  const properties: Record<string, unknown> = {
    Name: { title: [{ text: { content: exercise } }] },
    Date: { date: { start: date } },
    Unit: { select: { name: unit } },
  }
  if (weight !== null) properties.Weight = { number: weight }
  if (reps !== null) properties.Reps = { number: reps }
  if (location) properties.Location = { rich_text: [{ text: { content: location } }] }

  try {
    await notion.pages.create({
      parent: { database_id: databaseId },
      // Notion's typed client is strict about property shapes; our runtime
      // object matches the database schema documented in the setup guide.
      properties: properties as never,
    })
    return res.status(201).json({ ok: true })
  } catch (err) {
    console.error('Notion API error:', err)
    return res.status(500).json({ error: 'Failed to create workout' })
  }
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}
