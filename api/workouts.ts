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

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const token = process.env.NOTION_TOKEN
  const databaseId = process.env.NOTION_DATABASE_ID ?? '347f5a925c3a807193b4ce2e67218b59'

  if (!token) return res.status(500).json({ error: 'NOTION_TOKEN not set' })

  const notion = new Client({ auth: token })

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
