import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Dumbbell, TrendingUp, Flame, RefreshCw, ChevronRight, Moon, Sun, Settings } from 'lucide-react'
import { fetchWorkouts, deleteWorkout } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { makeLocationColor } from '@/lib/locationColors'
import { Card } from '@/components/ui/card'
import { LocationBadge } from '@/components/LocationBadge'
import { SwipeableCard } from '@/components/SwipeableCard'
import type { WorkoutEntry } from '@/lib/types'

interface HomePageProps {
  theme: 'dark' | 'light'
  onToggleTheme: () => void
}

export function HomePage({ theme, onToggleTheme }: HomePageProps) {
  const queryClient = useQueryClient()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const { data: workouts = [], isLoading, error } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => fetchWorkouts(),
  })

  async function handleRefresh() {
    setIsRefreshing(true)
    try {
      const fresh = await fetchWorkouts({ bust: true })
      queryClient.setQueryData(['workouts'], fresh)
    } finally {
      setIsRefreshing(false)
    }
  }

  async function handleDeleteEntry(id: string) {
    await deleteWorkout(id)
    queryClient.setQueryData(['workouts'], (old: WorkoutEntry[] | undefined) =>
      old ? old.filter((w) => w.id !== id) : old,
    )
  }

  const colorFor = makeLocationColor(workouts)

  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const thisWeek = workouts.filter((w) => {
    if (!w.date) return false
    return new Date(w.date) >= sevenDaysAgo
  })

  const fourteenDaysAgo = new Date()
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14)

  const previousWeek = workouts.filter((w) => {
    if (!w.date) return false
    const date = new Date(w.date)
    return date >= fourteenDaysAgo && date < sevenDaysAgo
  })

  const averageWeightChange = getAverageWeightChange(thisWeek, previousWeek)
  const volumeChange = getVolumeChange(thisWeek, previousWeek)

  const uniqueDays = new Set(thisWeek.map((w) => w.date ? w.date.split('T')[0] : 'unknown')).size

  const recent = workouts.slice(0, 30)
  const grouped = recent.reduce<Record<string, WorkoutEntry[]>>((acc, entry) => {
    const date = (entry.date ? entry.date.split('T')[0] : 'unknown')
    if (!acc[date]) acc[date] = []
    acc[date].push(entry)
    return acc
  }, {})
  const sortedDates = Object.keys(grouped).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime(),
  )

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div
            className="h-8 w-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }}
          />
          <p className="text-sm text-muted-foreground tracking-wide">Loading…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[60vh] p-6">
        <Card className="p-6 text-center w-full max-w-sm" style={{ borderColor: 'var(--danger-border)', background: 'var(--danger-soft)' }}>
          <p className="text-sm font-semibold mb-1" style={{ color: 'var(--danger-fg)' }}>Connection error</p>
          <p className="text-xs text-muted-foreground">
            Check your Notion token and database ID in{' '}
            <Link to="/settings" className="font-semibold underline underline-offset-2" style={{ color: 'var(--danger-fg)' }}>
              Settings
            </Link>
            , and make sure the database is shared with your integration.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 pb-6 max-w-lg mx-auto w-full page-enter">
      {/* Header */}
      <div className="flex items-start justify-between pt-1">
        <div>
          <h1
            className="text-4xl font-bold tracking-tight leading-none"
            style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, letterSpacing: '-0.01em' }}
          >
            Gradus
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
        <div className="flex items-center gap-1 mt-0.5 -mr-1">
          <button
            type="button"
            onClick={onToggleTheme}
            className="text-muted-foreground p-2 rounded-full transition-colors active:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{
              minWidth: '44px',
              minHeight: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--surface-subtle)',
              border: '1px solid var(--border)',
            }}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            <ThemeIcon className="h-4.5 w-4.5" />
          </button>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="text-muted-foreground p-2 rounded-full transition-colors disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{ minWidth: '44px', minHeight: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            aria-label="Refresh"
          >
            <RefreshCw className={`h-4.5 w-4.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
          <Link
            to="/settings"
            className="text-muted-foreground p-2 rounded-full transition-colors active:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{ minWidth: '44px', minHeight: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            aria-label="Settings"
          >
            <Settings className="h-4.5 w-4.5" />
          </Link>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2.5">
        <StatCard
          icon={<TrendingUp className="h-3.5 w-3.5" style={{ color: 'var(--success)' }} />}
          value={formatPercentChange(averageWeightChange)}
          label="avg wt"
          delay="0ms"
        />
        <StatCard
          icon={<Flame className="h-3.5 w-3.5" style={{ color: 'var(--warning)' }} />}
          value={uniqueDays}
          label="days"
          delay="60ms"
        />
        <StatCard
          icon={<Dumbbell className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />}
          value={formatPercentChange(volumeChange)}
          label="volume"
          delay="120ms"
        />
      </div>

      {/* Recent Activity */}
      <div>
        <p
          className="text-xs font-semibold uppercase tracking-widest mb-3"
          style={{ color: 'var(--section-label)', letterSpacing: '0.1em' }}
        >
          Recent Activity
        </p>
        <div className="flex flex-col gap-4">
          {sortedDates.slice(0, 7).map((date) => (
            <div key={date}>
              <p
                className="text-xs font-semibold mb-2 ml-0.5"
                style={{ color: 'var(--section-label)' }}
              >
                {formatDate(date)}
              </p>
              <div className="flex flex-col gap-1.5">
                {grouped[date].map((entry) => (
                  <SwipeableCard
                    key={entry.id}
                    onDelete={() => handleDeleteEntry(entry.id)}
                  >
                    <Link to={`/exercise/${encodeURIComponent(entry.name)}`}>
                      <div
                        className="flex items-center justify-between rounded-xl px-4 transition-all active:scale-[0.98] active:opacity-70"
                        style={{
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          minHeight: '52px',
                        }}
                      >
                        <div className="min-w-0 flex-1 py-3">
                          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                            <p className="min-w-[7rem] max-w-full flex-1 font-medium text-sm truncate leading-tight">
                              {entry.name}
                            </p>
                            {entry.location && (
                              <LocationBadge
                                location={entry.location}
                                color={colorFor(entry.location)}
                                className="shrink-0 max-w-[8.5rem]"
                              />
                            )}
                          </div>
                          {entry.notes && (
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              {entry.notes}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 ml-3 shrink-0">
                          <span className="flex items-baseline gap-1.5">
                            {entry.weight !== null && (
                              <span
                                className="font-bold text-lg"
                                style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700 }}
                              >
                                {entry.weight}
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground">
                              {[entry.unit, entry.reps !== null ? `× ${entry.reps}` : null]
                                .filter(Boolean)
                                .join(' ')}
                            </span>
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-40" />
                        </div>
                      </div>
                    </Link>
                  </SwipeableCard>
                ))}
              </div>
            </div>
          ))}
          {workouts.length === 0 && (
            <div className="flex flex-col items-center py-14 gap-3">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: 'var(--secondary)' }}
              >
                <Dumbbell className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">No workouts logged yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function getAverageWeightChange(thisWeek: WorkoutEntry[], previousWeek: WorkoutEntry[]) {
  const currentAverages = getAverageWeightsByExercise(thisWeek)
  const previousAverages = getAverageWeightsByExercise(previousWeek)
  const changes: number[] = []

  for (const [exercise, currentAverage] of currentAverages) {
    const previousAverage = previousAverages.get(exercise)
    if (!previousAverage) continue
    changes.push(((currentAverage - previousAverage) / previousAverage) * 100)
  }

  if (changes.length === 0) return null

  return changes.reduce((sum, change) => sum + change, 0) / changes.length
}

function getAverageWeightsByExercise(entries: WorkoutEntry[]) {
  const groups = new Map<string, { total: number; count: number }>()

  for (const entry of entries) {
    if (entry.weight === null || entry.weight <= 0) continue
    const key = `${entry.name.toLowerCase()}-${entry.unit ?? ''}`
    const group = groups.get(key) ?? { total: 0, count: 0 }
    group.total += entry.weight
    group.count += 1
    groups.set(key, group)
  }

  return new Map(
    Array.from(groups, ([exercise, group]) => [exercise, group.total / group.count]),
  )
}

function getVolumeChange(thisWeek: WorkoutEntry[], previousWeek: WorkoutEntry[]) {
  const currentVolume = getTotalVolume(thisWeek)
  const previousVolume = getTotalVolume(previousWeek)

  if (previousVolume <= 0) return null

  return ((currentVolume - previousVolume) / previousVolume) * 100
}

function getTotalVolume(entries: WorkoutEntry[]) {
  return entries.reduce((total, entry) => {
    if (entry.volume !== null) return total + entry.volume
    if (entry.weight !== null && entry.reps !== null) return total + entry.weight * entry.reps
    return total
  }, 0)
}

function formatPercentChange(value: number | null) {
  if (value === null || !Number.isFinite(value)) return '—'
  const rounded = Math.abs(value) < 10 ? value.toFixed(1) : Math.round(value).toString()
  const prefix = value > 0 ? '+' : ''

  return `${prefix}${rounded}%`
}

function StatCard({
  icon,
  value,
  label,
  delay,
}: {
  icon: React.ReactNode
  value: number | string
  label: string
  delay: string
}) {
  return (
    <div
      className="flex flex-col gap-1.5 rounded-xl p-3"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
      }}
    >
      <div className="flex items-center justify-between">
        {icon}
      </div>
      <div
        className="stat-number text-3xl font-bold leading-none tracking-tight"
        style={{
          fontFamily: "'Barlow Condensed', sans-serif",
          fontWeight: 800,
          animationDelay: delay,
        }}
      >
        {value}
      </div>
      <div
        className="text-xs font-medium uppercase tracking-wider"
        style={{ color: 'var(--section-label)', letterSpacing: '0.06em' }}
      >
        {label}
      </div>
    </div>
  )
}
