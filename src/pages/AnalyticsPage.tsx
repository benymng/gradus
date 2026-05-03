import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts'
import { fetchWorkouts } from '@/lib/api'
import { Card } from '@/components/ui/card'

// Use unambiguous day-of-week abbreviations (Tu/Th instead of T/T)
const DOW = ['Su', 'M', 'Tu', 'W', 'Th', 'F', 'Sa']

function buildMonthCells(year: number, month: number): (number | null)[] {
  const firstDow = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = []
  for (let i = 0; i < firstDow; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

function monthLabel(year: number, month: number) {
  return new Date(year, month, 1).toLocaleString('en-US', { month: 'short', year: 'numeric' })
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--tooltip-bg)',
  border: '1px solid var(--tooltip-border)',
  borderRadius: '10px',
  color: 'var(--tooltip-fg)',
  fontSize: 12,
}

const SECTION_LABEL: React.CSSProperties = {
  color: 'var(--section-label)',
  letterSpacing: '0.1em',
}

const CARD_STYLE = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
}

export function AnalyticsPage() {
  const { data: workouts = [], isLoading } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => fetchWorkouts(),
  })

  const today = new Date()
  const todayStr = today.toISOString().slice(0, 10)

  // Map of dateStr -> workout count
  const workoutsByDate = useMemo(() => {
    const map: Record<string, number> = {}
    for (const w of workouts) {
      if (!w.date) continue
      const d = w.date.slice(0, 10)
      map[d] = (map[d] || 0) + 1
    }
    return map
  }, [workouts])

  // Two months: previous and current
  const prevMonth = today.getMonth() === 0 ? 11 : today.getMonth() - 1
  const prevYear = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear()
  const months = [
    { year: prevYear, month: prevMonth },
    { year: today.getFullYear(), month: today.getMonth() },
  ]

  // Top exercises by total volume
  const volumeByExercise = useMemo(() => {
    const map: Record<string, number> = {}
    for (const w of workouts) {
      if (!w.name || !w.volume) continue
      map[w.name] = (map[w.name] || 0) + w.volume
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, volume]) => ({
        name: name.length > 15 ? name.slice(0, 14) + '…' : name,
        volume: Math.round(volume),
      }))
      .reverse() // bottom-to-top looks better in vertical bar chart
  }, [workouts])

  // Top 3 exercises by percentage weight increase (first session → latest session)
  const topProgressors = useMemo(() => {
    // Group max weight per date per exercise
    const byExercise: Record<string, Record<string, number>> = {}
    const unitMap: Record<string, string> = {}
    for (const w of workouts) {
      if (!w.name || !w.date || w.weight === null) continue
      const d = w.date.slice(0, 10)
      if (!byExercise[w.name]) byExercise[w.name] = {}
      byExercise[w.name][d] = Math.max(byExercise[w.name][d] ?? 0, w.weight)
      if (w.unit && !unitMap[w.name]) unitMap[w.name] = w.unit
    }

    return Object.entries(byExercise)
      .map(([name, dateMap]) => {
        const sorted = Object.entries(dateMap).sort((a, b) => a[0].localeCompare(b[0]))
        if (sorted.length < 2) return null
        const first = sorted[0][1]
        const last = sorted[sorted.length - 1][1]
        if (first === 0) return null
        const pctIncrease = ((last - first) / first) * 100
        const points = sorted.map(([date, weight]) => ({
          date: new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          }),
          weight,
        }))
        return { name, pctIncrease, points, unit: unitMap[name] ?? 'lbs', first, last }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null && x.pctIncrease > 0)
      .sort((a, b) => b.pctIncrease - a.pctIncrease)
      .slice(0, 3)
  }, [workouts])

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <div
          className="h-8 w-8 rounded-full border-2 animate-spin"
          style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 pb-6 max-w-lg mx-auto w-full page-enter">
      {/* Header */}
      <div className="pt-1">
        <h1
          className="text-4xl font-bold tracking-tight leading-none"
          style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, letterSpacing: '-0.01em' }}
        >
          Analytics
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Past two months</p>
      </div>

      {/* ── Consistency Calendar ── */}
      <Card style={CARD_STYLE} className="p-4">
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={SECTION_LABEL}>
          Consistency
        </p>

        <div className="grid grid-cols-2 gap-4">
          {months.map(({ year, month }) => {
            const cells = buildMonthCells(year, month)
            return (
              <div key={`${year}-${month}`}>
                <p className="text-sm font-semibold mb-2 leading-none">{monthLabel(year, month)}</p>
                {/* Day-of-week headers */}
                <div className="grid grid-cols-7 gap-[3px] mb-[3px]">
                  {DOW.map((d, i) => (
                    <div
                      key={i}
                      className="text-center"
                      style={{ color: 'var(--subtle-label)', fontSize: '9px', fontWeight: 600 }}
                    >
                      {d}
                    </div>
                  ))}
                </div>
                {/* Calendar cells */}
                <div className="grid grid-cols-7 gap-[3px]">
                  {cells.map((day, i) => {
                    if (day === null) {
                      return <div key={i} />
                    }
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                    const count = workoutsByDate[dateStr] ?? 0
                    const isToday = dateStr === todayStr
                    const isFuture = dateStr > todayStr

                    let bg = 'var(--calendar-empty)'
                    if (isFuture) bg = 'var(--calendar-future)'
                    else if (count >= 3) bg = 'var(--calendar-three)'
                    else if (count === 2) bg = 'var(--calendar-two)'
                    else if (count === 1) bg = 'var(--calendar-one)'
                    else if (isToday) bg = 'var(--calendar-today-empty)'

                    return (
                      <div
                        key={i}
                        title={`${dateStr}: ${count} workout${count !== 1 ? 's' : ''}`}
                        style={{
                          background: bg,
                          border: isToday ? '1px solid var(--calendar-today-border)' : '1px solid transparent',
                          borderRadius: '3px',
                          aspectRatio: '1',
                        }}
                      />
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 mt-3">
          <span style={{ color: 'var(--subtle-label)', fontSize: '10px' }}>Less</span>
          {['var(--calendar-empty)', 'var(--calendar-one)', 'var(--calendar-two)', 'var(--calendar-three)'].map((bg, i) => (
            <div
              key={i}
              style={{ background: bg, width: '10px', height: '10px', borderRadius: '2px' }}
            />
          ))}
          <span style={{ color: 'var(--subtle-label)', fontSize: '10px' }}>More</span>
        </div>
      </Card>

      {/* ── Top Progressors ── */}
      {topProgressors.length > 0 && (
        <Card style={CARD_STYLE} className="p-4">
          <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={SECTION_LABEL}>
            Most Improved
          </p>
          <div className="flex flex-col gap-5">
            {topProgressors.map(({ name, pctIncrease, points, unit, first, last }) => (
              <div key={name}>
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-sm font-semibold truncate max-w-[55%]">{name}</span>
                  <span
                    className="text-sm font-bold"
                    style={{ color: 'var(--success)', fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700 }}
                  >
                    +{pctIncrease.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs" style={{ color: 'var(--section-label)' }}>
                    {first} → {last} {unit}
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={60}>
                  <LineChart data={points} margin={{ top: 2, right: 4, bottom: 0, left: -30 }}>
                    <YAxis tick={false} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="var(--success)"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 3, strokeWidth: 0 }}
                    />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      cursor={{ stroke: 'var(--chart-grid)' }}
                      formatter={(v) => [`${v} ${unit}`, 'Weight']}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Volume by Exercise ── */}
      {volumeByExercise.length > 0 && (
        <Card style={CARD_STYLE} className="p-4">
          <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={SECTION_LABEL}>
            Volume by Exercise
          </p>
          <ResponsiveContainer width="100%" height={Math.max(volumeByExercise.length * 32, 120)}>
            <BarChart
              data={volumeByExercise}
              layout="vertical"
              margin={{ top: 0, right: 10, bottom: 0, left: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={90}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: 'var(--chart-grid)' }}
                formatter={(v) => [`${Number(v).toLocaleString()} lbs`, 'Volume']}
              />
              <Bar dataKey="volume" fill="var(--primary)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  )
}
