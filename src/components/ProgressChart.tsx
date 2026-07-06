import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import type { WorkoutEntry } from '@/lib/types'

interface ProgressChartProps {
  entries: WorkoutEntry[]
  metric: 'weight' | 'volume'
  colorFor?: (location: string) => string
}

const UNTAGGED = 'Untagged'

export function ProgressChart({ entries, metric, colorFor }: ProgressChartProps) {
  const valid = entries.filter(
    (e) => e.date && (metric === 'weight' ? e.weight !== null : e.volume !== null),
  )

  const locations = Array.from(
    new Set(valid.map((e) => e.location?.trim() || UNTAGGED)),
  ).sort((a, b) => (a === UNTAGGED ? 1 : b === UNTAGGED ? -1 : a.localeCompare(b)))

  // Recharts treats dots in dataKey as paths, so index-based keys keep
  // location names like "Gym 2.0" safe.
  const keyFor = new Map(locations.map((loc, i) => [loc, `loc${i}`]))

  // One row per calendar day, best value per location that day
  const byDate = new Map<string, Record<string, number>>()
  for (const e of valid) {
    const day = e.date!.slice(0, 10)
    const key = keyFor.get(e.location?.trim() || UNTAGGED)!
    const value = (metric === 'weight' ? e.weight : e.volume)!
    const row = byDate.get(day) ?? {}
    row[key] = row[key] === undefined ? value : Math.max(row[key], value)
    byDate.set(day, row)
  }

  const data = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, values]) => ({
      date: new Date(day + 'T12:00:00').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      ...values,
    }))

  if (data.length < 2) return null

  const multi = locations.length > 1
  const lineColor = (location: string) => {
    if (!multi) return 'var(--primary)'
    if (location === UNTAGGED) return 'var(--loc-untagged)'
    return colorFor?.(location) ?? 'var(--primary)'
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis
            dataKey="date"
            tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            domain={['auto', 'auto']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--tooltip-bg)',
              border: '1px solid var(--tooltip-border)',
              borderRadius: '10px',
              color: 'var(--tooltip-fg)',
              fontSize: 13,
            }}
            cursor={{ stroke: 'var(--chart-grid)' }}
          />
          {locations.map((location) => (
            <Line
              key={location}
              type="monotone"
              dataKey={keyFor.get(location)}
              name={location}
              connectNulls
              stroke={lineColor(location)}
              strokeWidth={2.5}
              dot={{ fill: lineColor(location), r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, strokeWidth: 0 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      {multi && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 px-4 pt-2">
          {locations.map((location) => (
            <span
              key={location}
              className="flex items-center gap-1.5 text-xs font-medium"
              style={{ color: 'var(--section-label)' }}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: lineColor(location) }}
              />
              {location}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
