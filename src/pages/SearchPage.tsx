import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Search, ChevronRight } from 'lucide-react'
import { fetchWorkouts } from '@/lib/api'
import { getExerciseSummaries, formatDate } from '@/lib/utils'
import { makeLocationColor } from '@/lib/locationColors'
import { Badge } from '@/components/ui/badge'
import { LocationBadge } from '@/components/LocationBadge'

export function SearchPage() {
  const [query, setQuery] = useState('')

  const { data: workouts = [], isLoading } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => fetchWorkouts(),
  })

  const colorFor = makeLocationColor(workouts)
  const summaries = getExerciseSummaries(workouts)
  const filtered = query
    ? summaries.filter((s) => s.name.toLowerCase().includes(query.toLowerCase()))
    : summaries

  return (
    <div className="flex flex-col h-full page-enter">
      {/* Sticky header with search */}
      <div
        className="shrink-0 px-4 pt-4 pb-3"
        style={{
          background: 'var(--background)',
          borderBottom: '1px solid var(--border)',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <h1
          className="text-3xl font-bold tracking-tight leading-none mb-3"
          style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800 }}
        >
          Exercises
        </h1>
        <div className="relative">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
            style={{ color: 'var(--section-label)' }}
          />
          <input
            placeholder="Search exercises…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground"
            style={{
              background: 'var(--surface-raised)',
              border: '1px solid var(--input)',
              borderRadius: '0.75rem',
              height: '44px',
              color: 'inherit',
              fontFamily: 'inherit',
              fontSize: '16px',
              transition: 'border-color 0.15s',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = 'var(--primary-border)'
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = 'var(--input)'
            }}
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 py-3" style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
        {isLoading ? (
          <div className="flex justify-center py-16">
            <div
              className="h-7 w-7 rounded-full border-2 border-t-transparent animate-spin"
              style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 max-w-lg mx-auto">
            {filtered.length > 0 && (
              <p
                className="text-xs font-semibold uppercase tracking-widest mb-2 ml-0.5"
                style={{ color: 'var(--section-label)', letterSpacing: '0.1em' }}
              >
                {query ? `${filtered.length} result${filtered.length !== 1 ? 's' : ''}` : `${filtered.length} exercises`}
              </p>
            )}
            {filtered.map((summary) => (
              <Link key={summary.name} to={`/exercise/${encodeURIComponent(summary.name)}`}>
                <div
                  className="flex items-center justify-between rounded-xl px-4 transition-all active:scale-[0.98] active:opacity-70"
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    minHeight: '56px',
                  }}
                >
                  <div className="min-w-0 flex-1 py-3">
                    <p className="font-medium text-sm truncate leading-tight">{summary.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--section-label)' }}>
                      {formatDate(summary.lastDate)} ·{' '}
                      {summary.lastReps !== null
                        ? `${summary.lastReps} ${summary.lastReps === 1 ? 'rep' : 'reps'}`
                        : 'No reps'}
                    </p>
                    {summary.locations.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {summary.locations.slice(0, 2).map((location) => (
                          <LocationBadge
                            key={location}
                            location={location}
                            color={colorFor(location)}
                            className="max-w-[120px]"
                          />
                        ))}
                        {summary.locations.length > 2 && (
                          <Badge
                            className="text-xs font-semibold"
                            style={{
                              background: 'var(--surface-subtle)',
                              color: 'var(--section-label)',
                              border: '1px solid var(--surface-active)',
                              padding: '1px 7px',
                            }}
                          >
                            +{summary.locations.length - 2}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 ml-3 shrink-0">
                    <span className="flex items-baseline gap-1.5">
                      {summary.lastWeight !== null && (
                        <span
                          className="font-bold text-xl"
                          style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700 }}
                        >
                          {summary.lastWeight}
                        </span>
                      )}
                      {summary.unit && (
                        <span className="text-xs text-muted-foreground">{summary.unit}</span>
                      )}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-40" />
                  </div>
                </div>
              </Link>
            ))}
            {!isLoading && filtered.length === 0 && (
              <div className="flex flex-col items-center py-16 gap-2">
                <Search className="h-8 w-8 text-muted-foreground opacity-30" />
                <p className="text-sm text-muted-foreground text-center">
                  {query ? `No exercises matching "${query}"` : 'No exercises found.'}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
