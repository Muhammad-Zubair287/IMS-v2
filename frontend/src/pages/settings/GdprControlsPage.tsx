import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  useGdprEraseUser,
  useGdprExportUser,
  useGdprFullExport,
} from '@/features/audit/hooks/useAuditLogs'

export default function GdprControlsPage() {
  const [userId, setUserId] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const eraseMutation = useGdprEraseUser()
  const exportUserMutation = useGdprExportUser()
  const fullExportMutation = useGdprFullExport()

  return (
    <div className="px-8 py-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-gray-900">GDPR Controls</h1>
          <p className="text-body-md text-gray-500 mt-0.5">Manage erase/export actions for compliance workflows.</p>
        </div>
        <Link
          to="/audit-log"
          className="h-10 px-4 rounded-btn border border-gray-300 bg-white text-label-md text-gray-700 hover:bg-gray-50 inline-flex items-center"
        >
          Back to Audit Log
        </Link>
      </div>

      <div className="bg-white rounded-card shadow-level-1 p-6 space-y-4">
        <h2 className="text-heading-sm font-semibold text-gray-900">User Scoped Actions</h2>
        <div>
          <label className="block text-label-md font-medium text-gray-700 mb-1">User ID</label>
          <input
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            className="input-field"
            placeholder="Enter user ID"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            disabled={!userId || eraseMutation.isPending}
            onClick={async () => {
              setMessage(null)
              const result = await eraseMutation.mutateAsync(userId)
              setMessage(`Erased ${result.erasedCount} audit record(s) for user ${userId}.`)
            }}
            className="h-9 px-4 rounded-btn border border-danger/30 text-label-md text-danger disabled:opacity-60"
          >
            Erase User Audit Data
          </button>

          <button
            type="button"
            disabled={!userId || exportUserMutation.isPending}
            onClick={async () => {
              setMessage(null)
              const rows = await exportUserMutation.mutateAsync(userId)
              setMessage(`Exported ${rows.length} audit record(s) for user ${userId}.`)
            }}
            className="h-9 px-4 rounded-btn border border-gray-300 text-label-md text-gray-700 disabled:opacity-60"
          >
            Export User Audit Data
          </button>
        </div>
      </div>

      <div className="bg-white rounded-card shadow-level-1 p-6 space-y-4">
        <h2 className="text-heading-sm font-semibold text-gray-900">Tenant Full Export</h2>
        <button
          type="button"
          disabled={fullExportMutation.isPending}
          onClick={async () => {
            setMessage(null)
            const job = await fullExportMutation.mutateAsync()
            setMessage(`Full export queued. Job ID: ${job.id}`)
          }}
          className="h-9 px-4 rounded-btn bg-accent text-white text-label-md font-medium hover:bg-accent-hover disabled:opacity-60"
        >
          Queue Full Tenant Export
        </button>
      </div>

      {message ? (
        <div className="rounded-card border border-success/30 bg-success-bg px-4 py-3 text-body-md text-success">
          {message}
        </div>
      ) : null}

      {eraseMutation.isError || exportUserMutation.isError || fullExportMutation.isError ? (
        <div className="rounded-card border border-danger/30 bg-danger-bg px-4 py-3 text-body-md text-danger">
          One or more GDPR actions failed. Please verify input and retry.
        </div>
      ) : null}
    </div>
  )
}
