import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, ChevronLeft, Plus, Send, X } from 'lucide-react'
import { fetchWorkouts } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { logWorkoutText } from '@/lib/workoutLog'
import { CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { LocationBadge } from '@/components/LocationBadge'
import { ProgressChart } from '@/components/ProgressChart'

type AddStatus = 'idle' | 'loading' | 'success' | 'error'
const UNTAGGED_LOCATION = '__untagged__'

export function ExercisePage() {
  const { name } = useParams<{ name: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const decodedName = decodeURIComponent(name ?? '')
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [quickAddText, setQuickAddText] = useState('')
  const [addStatus, setAddStatus] = useState<AddStatus>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('all')
  const quickAddRef = useRef<HTMLInputElement>(null)

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => fetchWorkouts(),
  })

  const allEntries = workouts
    .filter((w) => w.name.toLowerCase() === decodedName.toLowerCase())
    .sort((a, b) => {
      if (!a.date) return 1
      if (!b.date) return -1
      return new Date(b.date).getTime() - new Date(a.date).getTime()
    })

  const locationOptions = Array.from(
    new Set(
      allEntries
        .map((entry) => entry.location?.trim())
        .filter((location): location is string => Boolean(location)),
    ),
  ).sort((a, b) => a.localeCompare(b))
  const hasUntaggedEntries = allEntries.some((entry) => !entry.location?.trim())
  const hasLocationFilters = locationOptions.length + (hasUntaggedEntries ? 1 : 0) > 1
  const activeLocation = selectedLocation === 'all' || selectedLocation === UNTAGGED_LOCATION || locationOptions.includes(selectedLocation)
    ? selectedLocation
    : 'all'
  const entries = activeLocation === 'all'
    ? allEntries
    : activeLocation === UNTAGGED_LOCATION
    ? allEntries.filter((entry) => !entry.location?.trim())
    : allEntries.filter((entry) => entry.location?.trim() === activeLocation)
  const activeLocationLabel = activeLocation === UNTAGGED_LOCATION ? 'Untagged' : activeLocation
  const latest = entries[0]
  const isAdding = addStatus === 'loading'
  const isSuccess = addStatus === 'success'
  const isError = addStatus === 'error'

  useEffect(() => {
    if (showQuickAdd) quickAddRef.current?.focus()
  }, [showQuickAdd])

  async function handleQuickAdd() {
    const trimmed = quickAddText.trim()
    if (!trimmed || isAdding) return

    setAddStatus('loading')
    setErrorMsg('')

    try {
      await logWorkoutText(`${decodedName} ${trimmed}`)
      setAddStatus('success')
      setQuickAddText('')
      await queryClient.invalidateQueries({ queryKey: ['workouts'] })
      setTimeout(() => setAddStatus('idle'), 3000)
    } catch (err) {
      setAddStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong')
      setTimeout(() => setAddStatus('idle'), 4000)
    }
  }

  function handleQuickAddKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleQuickAdd()
    }

    if (e.key === 'Escape') {
      setShowQuickAdd(false)
      setQuickAddText('')
      setAddStatus('idle')
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 pt-3 pb-6 max-w-lg mx-auto w-full page-enter">
      {/* Back navigation — 44px touch target */}
      <div className="flex items-center gap-1 -ml-2">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center justify-center rounded-xl transition-colors"
          style={{ minWidth: '44px', minHeight: '44px' }}
          aria-label="Go back"
        >
          <ChevronLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <h1
          className="text-xl font-bold leading-tight flex-1 truncate"
          style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '22px', letterSpacing: '-0.01em' }}
        >
          {decodedName}
        </h1>
        <button
          onClick={() => setShowQuickAdd((open) => !open)}
          className="flex items-center justify-center rounded-xl transition-colors"
          style={{
            minWidth: '44px',
            minHeight: '44px',
            background: showQuickAdd ? 'var(--primary-soft)' : 'transparent',
            color: showQuickAdd ? 'var(--primary-strong)' : 'var(--muted-foreground)',
          }}
          aria-label={showQuickAdd ? 'Close quick add' : `Quick add ${decodedName}`}
        >
          {showQuickAdd ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
        </button>
      </div>

      {showQuickAdd && (
        <div className="flex flex-col gap-2">
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2"
            style={{
              background: 'var(--surface)',
              border: `1.5px solid ${isError ? 'var(--danger-border)' : isSuccess ? 'var(--success-border)' : 'var(--input)'}`,
              boxShadow: isError
                ? '0 0 0 3px var(--danger-soft)'
                : isSuccess
                ? '0 0 0 3px var(--success-soft)'
                : 'none',
            }}
          >
            <input
              ref={quickAddRef}
              value={quickAddText}
              onChange={(e) => {
                setQuickAddText(e.target.value)
                if (addStatus !== 'idle') setAddStatus('idle')
              }}
              onKeyDown={handleQuickAddKeyDown}
              placeholder="135 lbs 8 reps"
              disabled={isAdding || isSuccess}
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground/50"
              style={{ fontFamily: "'Barlow', sans-serif" }}
            />
            <button
              onClick={handleQuickAdd}
              disabled={!quickAddText.trim() || isAdding || isSuccess}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all active:scale-[0.96] disabled:opacity-40"
              style={{
                background: isSuccess ? 'var(--success-soft)' : 'var(--primary)',
                color: isSuccess ? 'var(--success)' : 'var(--primary-foreground)',
                boxShadow: !isSuccess && quickAddText.trim() ? 'var(--button-shadow)' : 'none',
              }}
              aria-label={`Log ${decodedName}`}
            >
              {isAdding ? (
                <div
                  className="h-4 w-4 rounded-full border-2 border-t-transparent animate-spin"
                  style={{ borderColor: 'var(--primary-foreground)', borderTopColor: 'transparent' }}
                />
              ) : isSuccess ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
          {isError && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm"
              style={{ background: 'var(--danger-soft)', color: 'var(--danger-fg)', border: '1px solid var(--danger-border)' }}
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              {errorMsg || 'Failed to log workout. Try again.'}
            </div>
          )}
        </div>
      )}

      {hasLocationFilters && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4" style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
          <button
            type="button"
            onClick={() => setSelectedLocation('all')}
            className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.97]"
            style={{
              background: activeLocation === 'all' ? 'var(--primary-soft)' : 'var(--surface-subtle)',
              color: activeLocation === 'all' ? 'var(--primary-strong)' : 'var(--section-label)',
              border: `1px solid ${activeLocation === 'all' ? 'var(--primary-border)' : 'var(--surface-active)'}`,
            }}
          >
            All
          </button>
          {hasUntaggedEntries && (
            <button
              type="button"
              onClick={() => setSelectedLocation(UNTAGGED_LOCATION)}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.97]"
              style={{
                background: activeLocation === UNTAGGED_LOCATION ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                color: activeLocation === UNTAGGED_LOCATION ? 'var(--primary-strong)' : 'var(--section-label)',
                border: `1px solid ${activeLocation === UNTAGGED_LOCATION ? 'var(--primary-border)' : 'var(--surface-active)'}`,
              }}
            >
              Untagged
            </button>
          )}
          {locationOptions.map((location) => (
            <button
              key={location}
              type="button"
              onClick={() => setSelectedLocation(location)}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.97] max-w-[180px] truncate"
              title={location}
              style={{
                background: activeLocation === location ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                color: activeLocation === location ? 'var(--primary-strong)' : 'var(--section-label)',
                border: `1px solid ${activeLocation === location ? 'var(--primary-border)' : 'var(--surface-active)'}`,
              }}
            >
              {location}
            </button>
          ))}
        </div>
      )}

      {/* Latest workout hero card */}
      {latest && (
        <div
          className="rounded-2xl p-5 relative overflow-hidden"
          style={{
            background: 'var(--hero-gradient)',
            border: '1px solid var(--primary-border)',
          }}
        >
          {/* Subtle radial glow */}
          <div
            className="absolute top-0 right-0 w-40 h-40 pointer-events-none"
            style={{
              background: 'var(--hero-glow)',
            }}
          />
          <div className="flex items-center justify-between gap-3 mb-4 relative">
            <p
              className="text-xs font-bold uppercase tracking-widest"
              style={{ color: 'var(--primary-strong)', letterSpacing: '0.12em' }}
            >
              Last Workout
            </p>
            {latest.location && <LocationBadge location={latest.location} className="max-w-[45%]" />}
          </div>
          <div className="flex items-end gap-5 relative">
            {latest.weight !== null && (
              <div>
                <div
                  className="leading-none"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontWeight: 800,
                    fontSize: '64px',
                    letterSpacing: '-0.02em',
                    lineHeight: 1,
                  }}
                >
                  {latest.weight}
                </div>
                <div className="text-sm mt-1" style={{ color: 'var(--primary-strong)' }}>
                  {latest.unit ?? 'lbs'}
                </div>
              </div>
            )}
            {latest.reps !== null && (
              <div className="pb-0.5">
                <div
                  className="font-bold leading-none"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontWeight: 700,
                    fontSize: '32px',
                    color: 'var(--primary-strong)',
                  }}
                >
                  ×{latest.reps}
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--section-label)' }}>reps</div>
              </div>
            )}
            <div className="ml-auto text-right pb-0.5">
              <div className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                {formatDate(latest.date)}
              </div>
              {latest.volume !== null && (
                <div className="text-xs mt-0.5" style={{ color: 'var(--section-label)' }}>
                  {latest.volume} vol
                </div>
              )}
            </div>
          </div>
          {latest.notes && (
            <p
              className="text-xs mt-4 pt-3 relative"
              style={{
                borderTop: '1px solid var(--primary-border)',
                color: 'var(--muted-foreground)',
              }}
            >
              {latest.notes}
            </p>
          )}
        </div>
      )}

      {/* Progress chart */}
      {entries.length >= 2 && (
        <div
          className="rounded-xl overflow-hidden"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
          }}
        >
          <CardHeader className="pb-2">
            <CardTitle
              className="text-xs font-bold uppercase tracking-widest"
              style={{ color: 'var(--section-label)', letterSpacing: '0.1em' }}
            >
              {activeLocation === 'all' ? 'Weight Over Time' : `${activeLocationLabel} Weight`}
            </CardTitle>
          </CardHeader>
          <div className="pr-2 pb-3 pl-1">
            <ProgressChart entries={entries} metric="weight" />
          </div>
        </div>
      )}

      {/* History list */}
      <div>
        <p
          className="text-xs font-bold uppercase tracking-widest mb-3"
          style={{ color: 'var(--section-label)', letterSpacing: '0.1em' }}
        >
          History · {entries.length} {entries.length === 1 ? 'set' : 'sets'}
        </p>
        <div className="flex flex-col gap-1.5">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between rounded-xl px-4"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                minHeight: '52px',
              }}
            >
              <div className="min-w-0 flex-1 py-3">
                <p className="text-sm font-medium leading-tight">{formatDate(entry.date)}</p>
                {entry.notes && (
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{entry.notes}</p>
                )}
                {entry.location && (
                  <div className="mt-1">
                    <LocationBadge location={entry.location} className="max-w-full" />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 ml-3 shrink-0">
                {entry.weight !== null && (
                  <span
                    className="font-bold text-base"
                    style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700 }}
                  >
                    {entry.weight}
                  </span>
                )}
                {entry.unit && (
                  <Badge
                    className="text-xs font-semibold"
                    style={{
                      background: 'var(--primary-soft)',
                      color: 'var(--primary-strong)',
                      border: '1px solid var(--primary-border)',
                      padding: '1px 7px',
                    }}
                  >
                    {entry.unit}
                  </Badge>
                )}
                {entry.reps !== null && (
                  <span className="text-xs text-muted-foreground">×{entry.reps}</span>
                )}
              </div>
            </div>
          ))}
          {entries.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">No data found.</p>
          )}
        </div>
      </div>
    </div>
  )
}
