import { useState, useRef, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { CheckCircle2, Send, Zap, AlertCircle, Webhook, PlusCircle } from 'lucide-react'
import { fetchWorkouts, createWorkout } from '@/lib/api'
import { logWorkoutText } from '@/lib/workoutLog'
import { getSettings } from '@/lib/settings'

type Status = 'idle' | 'loading' | 'success' | 'error'
type Mode = 'quick' | 'manual'

export function QuickAddPage() {
  const [mode, setMode] = useState<Mode>('quick')
  const queryClient = useQueryClient()

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => fetchWorkouts(),
  })

  // Derive unique exercise names sorted alphabetically (shared by both modes)
  const exerciseNames = useMemo(() => {
    const names = new Set(workouts.map((w) => w.name).filter(Boolean))
    return Array.from(names).sort((a, b) => a.localeCompare(b))
  }, [workouts])

  return (
    <div className="flex flex-col min-h-full px-4 pt-4 pb-6 max-w-lg mx-auto w-full page-enter">
      {/* Header */}
      <div className="flex items-start justify-between pt-1 mb-5">
        <div>
          <h1
            className="text-4xl font-bold tracking-tight leading-none"
            style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, letterSpacing: '-0.01em' }}
          >
            Add Workout
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {mode === 'quick' ? 'Log a workout in plain text' : 'Enter the details yourself'}
          </p>
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center mt-0.5"
          style={{ background: 'var(--primary-soft)', border: '1px solid var(--primary-border)' }}
        >
          <Zap className="h-4.5 w-4.5" style={{ color: 'var(--primary-strong)' }} />
        </div>
      </div>

      {/* Mode toggle */}
      <div
        className="flex p-1 rounded-xl mb-5"
        style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
      >
        <TabButton active={mode === 'quick'} onClick={() => setMode('quick')} icon={<Zap className="h-3.5 w-3.5" />}>
          Quick add
        </TabButton>
        <TabButton active={mode === 'manual'} onClick={() => setMode('manual')} icon={<PlusCircle className="h-3.5 w-3.5" />}>
          Manual
        </TabButton>
      </div>

      {mode === 'quick' ? (
        <QuickAddForm exerciseNames={exerciseNames} onLogged={() => queryClient.invalidateQueries({ queryKey: ['workouts'] })} />
      ) : (
        <ManualAddForm exerciseNames={exerciseNames} onLogged={() => queryClient.invalidateQueries({ queryKey: ['workouts'] })} />
      )}
    </div>
  )
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-1 items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-all"
      style={{
        background: active ? 'var(--surface)' : 'transparent',
        color: active ? 'var(--foreground)' : 'var(--muted-foreground)',
        boxShadow: active ? 'var(--button-shadow)' : 'none',
        border: active ? '1px solid var(--border)' : '1px solid transparent',
      }}
    >
      {icon}
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Quick add (natural language → webhook)                              */
/* ------------------------------------------------------------------ */

function QuickAddForm({
  exerciseNames,
  onLogged,
}: {
  exerciseNames: string[]
  onLogged: () => void
}) {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const suggestions = useMemo(() => {
    if (!text.trim()) return exerciseNames.slice(0, 8)
    const query = text.toLowerCase()
    return exerciseNames.filter((name) => name.toLowerCase().includes(query)).slice(0, 6)
  }, [text, exerciseNames])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  async function handleSubmit() {
    if (!text.trim() || status === 'loading') return
    setStatus('loading')
    setErrorMsg('')
    try {
      await logWorkoutText(text)
      setStatus('success')
      setText('')
      setShowSuggestions(false)
      onLogged()
      setTimeout(() => setStatus('idle'), 3000)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong')
      setTimeout(() => setStatus('idle'), 4000)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  function applySuggestion(name: string) {
    setText(name + ' ')
    setShowSuggestions(false)
    inputRef.current?.focus()
  }

  const isLoading = status === 'loading'
  const isSuccess = status === 'success'
  const isError = status === 'error'
  const hasWebhook = Boolean(getSettings().webhookUrl)

  return (
    <>
      {/* No webhook configured notice */}
      {!hasWebhook && (
        <Link
          to="/settings"
          className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-sm mb-4 transition-colors active:scale-[0.99]"
          style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
        >
          <Webhook className="h-4 w-4 shrink-0" style={{ color: 'var(--warning)' }} />
          <span className="text-muted-foreground">
            No webhook set — add one in Settings, or use the <strong className="text-foreground">Manual</strong> tab.
          </span>
        </Link>
      )}

      {/* Input area */}
      <div className="relative flex flex-col gap-3">
        <div
          className="relative rounded-2xl overflow-hidden transition-all"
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
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setShowSuggestions(true)
              if (status !== 'idle') setStatus('idle')
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowSuggestions(true)}
            placeholder={'bench press 135 lbs 8 reps'}
            disabled={isLoading || isSuccess}
            rows={3}
            className="w-full resize-none bg-transparent px-4 pt-4 pb-3 text-base outline-none placeholder:text-muted-foreground/50 leading-relaxed"
            style={{ fontFamily: "'Barlow', sans-serif" }}
          />
          <div className="flex items-center justify-between px-4 pb-3 pt-1">
            <p className="text-xs text-muted-foreground/60">
              Press <kbd
                className="text-xs px-1 py-0.5 rounded"
                style={{ background: 'var(--input)', fontFamily: 'monospace' }}
              >↵</kbd> to log
            </p>
            <button
              onClick={handleSubmit}
              disabled={!text.trim() || isLoading || isSuccess}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all active:scale-[0.96] disabled:opacity-40"
              style={{
                background: isSuccess ? 'var(--success-soft)' : 'var(--primary)',
                color: isSuccess ? 'var(--success)' : 'var(--primary-foreground)',
                boxShadow: !isSuccess && text.trim() ? 'var(--button-shadow)' : 'none',
              }}
            >
              {isLoading ? (
                <div
                  className="h-3.5 w-3.5 rounded-full border-2 border-t-transparent animate-spin"
                  style={{ borderColor: 'var(--primary-foreground)', borderTopColor: 'transparent' }}
                />
              ) : isSuccess ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {isLoading ? 'Logging…' : isSuccess ? 'Logged!' : 'Log'}
            </button>
          </div>
        </div>

        {/* Error message */}
        {isError && (
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm"
            style={{ background: 'var(--danger-soft)', color: 'var(--danger-fg)', border: '1px solid var(--danger-border)' }}
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg || 'Failed to log workout. Try again.'}
          </div>
        )}

        {/* Suggestions */}
        {showSuggestions && suggestions.length > 0 && !isSuccess && (
          <div className="flex flex-col gap-1">
            <p
              className="text-xs font-semibold uppercase tracking-widest ml-0.5"
              style={{ color: 'var(--section-label)', letterSpacing: '0.1em' }}
            >
              Exercises
            </p>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => applySuggestion(name)}
                  className="px-3 py-1.5 rounded-lg text-sm transition-all active:scale-[0.97] opacity-70"
                  style={{
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--surface-active)',
                  }}
                >
                  <span
                    className="text-xs font-mono tracking-tight"
                    style={{ color: 'var(--section-label)' }}
                  >
                    {name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Manual add (structured form → Notion directly)                      */
/* ------------------------------------------------------------------ */

function todayLocalISO() {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10)
}

function ManualAddForm({
  exerciseNames,
  onLogged,
}: {
  exerciseNames: string[]
  onLogged: () => void
}) {
  const [exercise, setExercise] = useState('')
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [unit, setUnit] = useState<'lb' | 'kg'>('lb')
  const [location, setLocation] = useState('')
  const [date, setDate] = useState(todayLocalISO())
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const isLoading = status === 'loading'
  const isSuccess = status === 'success'
  const canSubmit = exercise.trim().length > 0 && !isLoading

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return
    setStatus('loading')
    setErrorMsg('')
    try {
      await createWorkout({
        exercise: exercise.trim(),
        weight: weight.trim() ? Number(weight) : null,
        reps: reps.trim() ? Number(reps) : null,
        unit,
        location: location.trim(),
        date,
      })
      setStatus('success')
      setExercise('')
      setWeight('')
      setReps('')
      setLocation('')
      onLogged()
      setTimeout(() => setStatus('idle'), 2500)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong')
      setTimeout(() => setStatus('idle'), 4000)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Exercise</span>
        <input
          list="exercise-options"
          value={exercise}
          onChange={(e) => setExercise(e.target.value)}
          placeholder="Bench Press"
          autoComplete="off"
          className="setup-input"
        />
        <datalist id="exercise-options">
          {exerciseNames.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Weight</span>
          <div className="flex items-stretch gap-2">
            <input
              type="number"
              inputMode="decimal"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="135"
              min="0"
              step="any"
              className="setup-input flex-1 min-w-0"
            />
            <div
              className="flex rounded-xl overflow-hidden shrink-0"
              style={{ border: '1.5px solid var(--input)' }}
            >
              {(['lb', 'kg'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className="px-2.5 text-sm font-semibold transition-colors"
                  style={{
                    background: unit === u ? 'var(--primary)' : 'transparent',
                    color: unit === u ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                  }}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Reps</span>
          <input
            type="number"
            inputMode="numeric"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            placeholder="8"
            min="0"
            step="1"
            className="setup-input"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">
          Location <span className="text-muted-foreground font-normal">· optional</span>
        </span>
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. PAC"
          autoComplete="off"
          className="setup-input"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Date</span>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="setup-input"
        />
      </label>

      {status === 'error' && (
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm"
          style={{ background: 'var(--danger-soft)', color: 'var(--danger-fg)', border: '1px solid var(--danger-border)' }}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {errorMsg || 'Failed to add workout. Try again.'}
        </div>
      )}

      <button
        type="submit"
        disabled={!canSubmit || isSuccess}
        className="flex items-center justify-center gap-2 mt-1 px-4 py-3 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-40"
        style={{
          background: isSuccess ? 'var(--success-soft)' : 'var(--primary)',
          color: isSuccess ? 'var(--success)' : 'var(--primary-foreground)',
          boxShadow: !isSuccess && canSubmit ? 'var(--button-shadow)' : 'none',
        }}
      >
        {isLoading ? (
          <div
            className="h-4 w-4 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: 'var(--primary-foreground)', borderTopColor: 'transparent' }}
          />
        ) : isSuccess ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : (
          <PlusCircle className="h-4 w-4" />
        )}
        {isLoading ? 'Adding…' : isSuccess ? 'Added!' : 'Add workout'}
      </button>
    </form>
  )
}
