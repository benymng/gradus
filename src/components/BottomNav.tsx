import { Home, Search, PlusCircle, BarChart2, Moon, Sun } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

type Theme = 'dark' | 'light'

const tabs = [
  { path: '/', label: 'Home', Icon: Home },
  { path: '/analytics', label: 'Stats', Icon: BarChart2 },
  { path: '/search', label: 'Search', Icon: Search },
  { path: '/add', label: 'Add', Icon: PlusCircle },
]

interface BottomNavProps {
  theme: Theme
  onToggleTheme: () => void
}

export function BottomNav({ theme, onToggleTheme }: BottomNavProps) {
  const location = useLocation()
  // Show the icon for the theme you will SWITCH TO (not the current theme)
  const ThemeIcon = theme === 'dark' ? Sun : Moon

  return (
    <nav
      className="shrink-0 border-t border-border z-50"
      style={{
        background: 'var(--nav-background)',
        backdropFilter: 'blur(20px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(20px) saturate(1.4)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div className="flex max-w-lg mx-auto">
        {tabs.map(({ path, label, Icon }) => {
          const active = location.pathname === path
          return (
            <Link
              key={path}
              to={path}
              className={cn(
                'flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors select-none',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active ? 'text-primary' : 'text-muted-foreground',
              )}
              style={{ minHeight: '56px', paddingTop: '10px', paddingBottom: '10px' }}
            >
              <div className="relative flex items-center justify-center">
                {active && (
                  <span
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'var(--primary-soft)',
                      width: '40px',
                      height: '32px',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                )}
                <Icon className="relative h-5 w-5" strokeWidth={active ? 2.5 : 1.75} />
              </div>
              <span className={cn('tracking-wide', active ? 'font-semibold' : '')}>{label}</span>
            </Link>
          )
        })}
        <button
          type="button"
          onClick={onToggleTheme}
          className="group flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors select-none active:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ minHeight: '56px', paddingTop: '10px', paddingBottom: '10px' }}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          <div className="relative flex items-center justify-center">
            <span
              className="absolute rounded-full opacity-0 transition-opacity group-active:opacity-100"
              style={{
                background: 'var(--primary-soft)',
                width: '40px',
                height: '32px',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            />
            <ThemeIcon className="relative h-5 w-5" strokeWidth={1.9} />
          </div>
          <span className="tracking-wide">Theme</span>
        </button>
      </div>
    </nav>
  )
}
