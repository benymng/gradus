import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BottomNav } from '@/components/BottomNav'
import { isConfigured, onSettingsChange } from '@/lib/settings'

const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })))
const SearchPage = lazy(() => import('@/pages/SearchPage').then((m) => ({ default: m.SearchPage })))
const ExercisePage = lazy(() => import('@/pages/ExercisePage').then((m) => ({ default: m.ExercisePage })))
const QuickAddPage = lazy(() => import('@/pages/QuickAddPage').then((m) => ({ default: m.QuickAddPage })))
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })))
const SetupPage = lazy(() => import('@/pages/SetupPage').then((m) => ({ default: m.SetupPage })))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
})

type Theme = 'dark' | 'light'

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark'

  const saved = window.localStorage.getItem('gradus-theme')
  if (saved === 'dark' || saved === 'light') return saved

  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [configured, setConfigured] = useState(isConfigured)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('gradus-theme', theme)
  }, [theme])

  useEffect(() => onSettingsChange(() => setConfigured(isConfigured())), [])

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div
          className="flex flex-col text-foreground"
          style={{ height: '100vh', paddingTop: 'env(safe-area-inset-top)' }}
        >
          <main className="flex-1 overflow-y-auto" style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
            <Suspense fallback={null}>
              {configured ? (
                <Routes>
                  <Route path="/" element={<HomePage theme={theme} onToggleTheme={toggleTheme} />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/exercise/:name" element={<ExercisePage />} />
                  <Route path="/add" element={<QuickAddPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/settings" element={<SetupPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              ) : (
                <SetupPage onboarding />
              )}
            </Suspense>
          </main>
          {configured && <BottomNav />}
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
