import { Badge } from '@/components/ui/badge'

interface LocationBadgeProps {
  location: string
  className?: string
  color?: string
}

export function LocationBadge({ location, className, color }: LocationBadgeProps) {
  return (
    <Badge
      className={`min-w-0 max-w-full ${className ?? ''}`}
      style={{
        background: 'var(--surface-subtle)',
        color: 'var(--section-label)',
        border: '1px solid var(--surface-active)',
        padding: '1px 7px',
      }}
      title={location}
    >
      <span
        className="mr-1.5 h-2 w-2 shrink-0 rounded-full"
        style={{ background: color ?? 'var(--subtle-label)' }}
      />
      <span className="min-w-0 truncate">{location}</span>
    </Badge>
  )
}
