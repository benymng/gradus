import { MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface LocationBadgeProps {
  location: string
  className?: string
}

export function LocationBadge({ location, className }: LocationBadgeProps) {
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
      <MapPin className="h-3 w-3 mr-1" />
      <span className="min-w-0 truncate">{location}</span>
    </Badge>
  )
}
