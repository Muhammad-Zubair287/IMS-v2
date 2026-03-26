import { cn } from '@/lib/utils'
import { STATUS_COLORS, TIER_COLORS } from '@/constants'

interface StatusChipProps {
  status: string
  className?: string
}

export function TenantStatusChip({ status, className }: StatusChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize',
        STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-600',
        className,
      )}
    >
      {status.replace('_', ' ')}
    </span>
  )
}

interface TierChipProps {
  tier: string
  className?: string
}

export function TenantTierChip({ tier, className }: TierChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize',
        TIER_COLORS[tier] ?? 'bg-gray-100 text-gray-600',
        className,
      )}
    >
      {tier}
    </span>
  )
}
