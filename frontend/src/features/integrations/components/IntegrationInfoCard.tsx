import IntegrationStatusBadge from './IntegrationStatusBadge'
import type { IntegrationStatus } from '../types'

interface IntegrationInfoCardProps {
  status: IntegrationStatus
  errorCount: number
  lastSyncAt?: string
}

export default function IntegrationInfoCard({ status, errorCount, lastSyncAt }: IntegrationInfoCardProps) {
  return (
    <div className="mt-6 bg-white rounded-card shadow-level-1 p-6">
      <div className="flex items-center justify-between">
        <p className="text-body-md text-gray-700">Connection Status</p>
        <IntegrationStatusBadge status={status} />
      </div>
      <p className="text-body-md text-gray-700 mt-3">Errors: <span className="font-semibold tabular-nums">{errorCount}</span></p>
      <p className="text-body-md text-gray-700 mt-2">
        Last Sync: <span className="font-semibold">{lastSyncAt ? new Date(lastSyncAt).toLocaleString() : 'Never'}</span>
      </p>
    </div>
  )
}
