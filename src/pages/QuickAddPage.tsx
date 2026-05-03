import { useState, useRef, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Send, Zap, AlertCircle } from 'lucide-react'
import { fetchWorkouts } from '@/lib/api'

// Use VITE_WEBHOOK_URL env var (set in .env.local or Vercel). Falls back to the
// default endpoint so the app still works without configuration.
const WEBHOOK_URL = (import.meta.env.VITE_WEBHOOK_URL as string) ?? 'https://n8n.benjaminng.ca/webhook/workout-log'

type Status = 'idle' | 'loading' | 'success' | 'error'

export function QuickAddPage() {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const queryClient = useQueryClient()

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => fetchWorkouts(),
  })

  // Derive unique exercise names sorted alphabetically
  const exerciseNames = useMemo(() => {
    const names = new Set(workouts.map((w) => w.name).filter(Boolean))
    return Array.from(names).sort((a, b) => a.localeCompare(b))
  }, [workouts])

  // Filter suggestions based on the first "word group" typed (before numbers/units)
  const suggestions = useMemo(() => {
    if (!text.trim()) return exerciseNames.slice(0, 8)
    const query = text.toLowerCase()
    return exerciseNames
      .filter((name) => name.toLowerCase().includes(query))
      .slice(0, 6)
  }, [text, exerciseNames])

  useEffect(() => {
    // Auto-focus on mount
    inputRef.current?.focus()
  }, [])

  async function handleSubmit() {
    if (!text.trim() || status === 'loading') return
    setStatus('loading')
    setErrorMsg('')
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() }),
      })
      if (!res.ok) throw new Error(`Server responded ${res.status}`)
      setStatus('success')
      setText('')
      setShowSuggestions(false)
      // Invalidate cache so data refreshes on next load
      await queryClient.invalidateQueries({ queryKey: ['workouts'] })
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

  return (
    <div className="flex flex-col min-h-full px-4 pt-4 pb-6 max-w-lg mx-auto w-full page-enter">
      {/* Header */}
      <div className="flex items-start justify-between pt-1 mb-6">
        <div>
          <h1
            className="text-4xl font-bold tracking-tight leading-none"
            style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, letterSpacing: '-0.01em' }}
          >
            Quick Add
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Log a workout in plain text</p>
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center mt-0.5"
          style={{ background: 'var(--primary-soft)', border: '1px solid var(--primary-border)' }}
        >
          <Zap className="h-4.5 w-4.5" style={{ color: 'var(--primary-strong)' }} />
        </div>
      </div>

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
    </div>
  )
}
