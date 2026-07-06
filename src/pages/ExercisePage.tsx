import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, ChevronLeft, Minus, Plus, X } from 'lucide-react'
import { fetchWorkouts } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { logWorkoutText } from '@/lib/workoutLog'
import { makeLocationColor } from '@/lib/locationColors'
import { CardHeader, CardTitle } from '@/components/ui/card'
import { LocationBadge } from '@/components/LocationBadge'
import { ProgressChart } from '@/components/ProgressChart'
import type { WorkoutEntry } from '@/lib/types'

type AddStatus = 'idle' | 'loading' | 'success' | 'error'
const UNTAGGED_LOCATION = '__untagged__'

export function ExercisePage() {
  const { name } = useParams<{ name: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const decodedName = decodeURIComponent(name ?? '')
  const [showQuickAdd, setShowQuickAdd] = useState(true)
  // undefined = untouched, so the composer follows the most recent set
  const [addLocationInput, setAddLocationInput] = useState<string | null | undefined>(undefined)
  const [customLocationOpen, setCustomLocationOpen] = useState(false)
  const [customLocation, setCustomLocation] = useState('')
  // null = untouched, so weight/reps prefill from the last set at the chosen location
  const [weightInput, setWeightInput] = useState<string | null>(null)
  const [repsInput, setRepsInput] = useState<string | null>(null)
  const [addStatus, setAddStatus] = useState<AddStatus>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('all')

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => fetchWorkouts(),
  })

  const colorFor = makeLocationColor(workouts)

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
  const unit = allEntries.find((entry) => entry.unit)?.unit ?? 'lbs'
  const isAdding = addStatus === 'loading'
  const isSuccess = addStatus === 'success'
  const isError = addStatus === 'error'

  // Composer values derive from the last set at the chosen location until edited
  const addLocation = addLocationInput === undefined
    ? allEntries[0]?.location?.trim() || null
    : addLocationInput
  const prefillEntry = addLocation
    ? allEntries.find((entry) => entry.location?.trim() === addLocation)
    : allEntries[0]
  const weight = weightInput ?? (prefillEntry?.weight != null ? String(prefillEntry.weight) : '')
  const reps = repsInput ?? (prefillEntry?.reps != null ? String(prefillEntry.reps) : '')

  function selectAddLocation(location: string) {
    setCustomLocationOpen(false)
    if (addStatus !== 'idle') setAddStatus('idle')
    setAddLocationInput(addLocation === location ? null : location)
    // Re-derive weight/reps from the newly chosen location's last set
    setWeightInput(null)
    setRepsInput(null)
  }

  async function handleQuickAdd() {
    const trimmedWeight = weight.trim()
    if (!trimmedWeight || isAdding) return

    const location = customLocationOpen ? customLocation.trim() : addLocation
    const parts = [decodedName, `${trimmedWeight} ${unit}`]
    const repsValue = reps.trim() ? Number.parseInt(reps, 10) : null
    if (repsValue !== null && Number.isFinite(repsValue)) parts.push(`${repsValue} reps`)
    if (location) parts.push(`at ${location}`)

    setAddStatus('loading')
    setErrorMsg('')

    try {
      await logWorkoutText(parts.join(' '))
      setAddStatus('success')

      // Show the new set immediately; the real row replaces it on next refresh
      const optimistic = buildOptimisticEntry(decodedName, trimmedWeight, repsValue, unit, location)
      queryClient.setQueryData(['workouts'], (old: WorkoutEntry[] | undefined) =>
        old ? [optimistic, ...old] : [optimistic],
      )

      setTimeout(() => setAddStatus('idle'), 2500)
    } catch (err) {
      setAddStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong')
      setTimeout(() => setAddStatus('idle'), 4000)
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

      {/* Set composer */}
      {showQuickAdd && (
        <div
          className="flex flex-col gap-3 rounded-2xl p-4"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest"
            style={{ color: 'var(--section-label)', letterSpacing: '0.1em' }}
          >
            Log a set
          </p>

          {/* Location picker */}
          <div className="flex flex-wrap gap-1.5">
            {locationOptions.map((location) => {
              const selected = !customLocationOpen && addLocation === location
              return (
                <button
                  key={location}
                  type="button"
                  onClick={() => selectAddLocation(location)}
                  className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all active:scale-[0.97] max-w-[180px]"
                  title={location}
                  style={{
                    background: selected ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                    color: selected ? 'var(--primary-strong)' : 'var(--section-label)',
                    border: `1px solid ${selected ? 'var(--primary-border)' : 'var(--surface-active)'}`,
                  }}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: colorFor(location) }}
                  />
                  <span className="truncate">{location}</span>
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => {
                setCustomLocationOpen((open) => !open)
                if (addStatus !== 'idle') setAddStatus('idle')
              }}
              className="rounded-full px-3 py-2 text-xs font-semibold transition-all active:scale-[0.97]"
              style={{
                background: customLocationOpen ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                color: customLocationOpen ? 'var(--primary-strong)' : 'var(--section-label)',
                border: `1px solid ${customLocationOpen ? 'var(--primary-border)' : 'var(--surface-active)'}`,
              }}
            >
              {locationOptions.length > 0 ? 'Other…' : 'Add location…'}
            </button>
          </div>
          {customLocationOpen && (
            <input
              value={customLocation}
              onChange={(e) => setCustomLocation(e.target.value)}
              placeholder="Location name"
              autoFocus
              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground/50"
              style={{
                background: 'var(--surface-subtle)',
                border: '1px solid var(--input)',
                color: 'inherit',
                fontFamily: 'inherit',
              }}
            />
          )}

          {/* Weight + reps steppers */}
          <div className="grid grid-cols-2 gap-2.5">
            <Stepper
              label={`Weight (${unit})`}
              value={weight}
              onChange={(v) => {
                setWeightInput(v)
                if (addStatus !== 'idle') setAddStatus('idle')
              }}
              step={2.5}
              inputMode="decimal"
            />
            <Stepper
              label="Reps"
              value={reps}
              onChange={(v) => {
                setRepsInput(v)
                if (addStatus !== 'idle') setAddStatus('idle')
              }}
              step={1}
              inputMode="numeric"
            />
          </div>

          <button
            onClick={handleQuickAdd}
            disabled={!weight.trim() || isAdding || isSuccess}
            className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-40"
            style={{
              background: isSuccess ? 'var(--success-soft)' : 'var(--primary)',
              color: isSuccess ? 'var(--success)' : 'var(--primary-foreground)',
              border: isSuccess ? '1px solid var(--success-border)' : '1px solid transparent',
              boxShadow: !isSuccess && weight.trim() ? 'var(--button-shadow)' : 'none',
              minHeight: '48px',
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
              <Plus className="h-4 w-4" />
            )}
            {isAdding ? 'Logging…' : isSuccess ? 'Logged!' : 'Log set'}
          </button>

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
              className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.97] max-w-[180px]"
              title={location}
              style={{
                background: activeLocation === location ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                color: activeLocation === location ? 'var(--primary-strong)' : 'var(--section-label)',
                border: `1px solid ${activeLocation === location ? 'var(--primary-border)' : 'var(--surface-active)'}`,
              }}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: colorFor(location) }}
              />
              <span className="truncate">{location}</span>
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
            {latest.location && (
              <LocationBadge
                location={latest.location}
                color={colorFor(latest.location)}
                className="max-w-[45%]"
              />
            )}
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
            <ProgressChart entries={entries} metric="weight" colorFor={colorFor} />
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
                    <LocationBadge
                      location={entry.location}
                      color={colorFor(entry.location)}
                      className="max-w-full"
                    />
                  </div>
                )}
              </div>
              <div className="flex items-baseline gap-1.5 ml-3 shrink-0">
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

function buildOptimisticEntry(
  name: string,
  weightText: string,
  reps: number | null,
  unit: string,
  location: string | null | undefined,
): WorkoutEntry {
  const weight = Number.parseFloat(weightText)
  return {
    id: `local-${Date.now()}`,
    name,
    date: new Date().toISOString().slice(0, 10),
    weight: Number.isFinite(weight) ? weight : null,
    reps,
    unit,
    volume: Number.isFinite(weight) && reps !== null ? weight * reps : null,
    location: location || null,
    notes: null,
  }
}

function Stepper({
  label,
  value,
  onChange,
  step,
  inputMode,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  step: number
  inputMode: 'decimal' | 'numeric'
}) {
  function bump(delta: number) {
    const current = Number.parseFloat(value)
    const next = (Number.isFinite(current) ? current : 0) + delta
    onChange(next <= 0 ? '' : String(Math.round(next * 100) / 100))
  }

  return (
    <div
      className="rounded-xl p-3"
      style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
    >
      <p
        className="text-xs font-semibold uppercase tracking-wider"
        style={{ color: 'var(--section-label)', letterSpacing: '0.06em' }}
      >
        {label}
      </p>
      <div className="flex items-center gap-1 mt-1.5">
        <button
          type="button"
          onClick={() => bump(-step)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-all active:scale-[0.94]"
          style={{ background: 'var(--surface-active)', color: 'var(--foreground)' }}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="h-4 w-4" />
        </button>
        <input
          value={value}
          onChange={(e) => {
            const next = e.target.value.replace(inputMode === 'numeric' ? /[^0-9]/g : /[^0-9.]/g, '')
            onChange(next)
          }}
          inputMode={inputMode}
          placeholder="0"
          className="w-full min-w-0 bg-transparent text-center outline-none placeholder:text-muted-foreground/40"
          style={{
            fontFamily: "'Barlow Condensed', sans-serif",
            fontWeight: 700,
            // Shrink long values like 167.5 so they never clip
            fontSize: value.length > 4 ? '19px' : value.length > 3 ? '21px' : '24px',
          }}
          aria-label={label}
        />
        <button
          type="button"
          onClick={() => bump(step)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-all active:scale-[0.94]"
          style={{ background: 'var(--surface-active)', color: 'var(--foreground)' }}
          aria-label={`Increase ${label}`}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
