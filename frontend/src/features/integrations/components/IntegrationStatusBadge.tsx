import type { IntegrationStatus } from '../types'

const STATUS_CLASS: Record<IntegrationStatus, string> = {
  connected: 'bg-success-bg text-success',
  disconnected: 'bg-gray-100 text-gray-600',
  error: 'bg-danger-bg text-danger',
  rate_limited: 'bg-warning-bg text-warning',
}

const STATUS_LABEL: Record<IntegrationStatus, string> = {
  connected: 'Connected',
  disconnected: 'Disconnected',
  error: 'Error',
  rate_limited: 'Rate Limited',
}

export default function IntegrationStatusBadge({ status }: { status: IntegrationStatus }) {
  return (
    <span className={['inline-flex items-center rounded-chip px-2 py-0.5 text-label-sm font-semibold', STATUS_CLASS[status]].join(' ')}>
      {STATUS_LABEL[status]}
    </span>
  )
}
