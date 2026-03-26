import { useState } from 'react'
import { Download, Trash2, AlertCircle, CheckCircle, Clock } from 'lucide-react'
import { useReportHistory, useReportCatalog } from '../hooks/useReports'
import { getReportJobStatusLabel, ACTIVE_REPORT_JOB_STATUSES } from '../utils/reportJobState'
import type { ReportHistoryParams } from '../types'

export function ReportHistory() {
  const [params, setParams] = useState<ReportHistoryParams>({ limit: 20 })
  const [selectedType, setSelectedType] = useState<string>('')

  const { data: historyResult, isLoading, error } = useReportHistory(params)
  const { data: catalogItems } = useReportCatalog()

  if (isLoading) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-6 h-6 rounded-full border-2 border-accent border-t-transparent" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>Failed to load report history. Please try again.</span>
        </div>
      </div>
    )
  }

  const jobs = historyResult?.jobs ?? []
  const total = historyResult?.total ?? 0

  if (jobs.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Report History</h2>
        <div className="flex flex-col items-center gap-2 py-12">
          <Clock className="w-12 h-12 text-gray-300" />
          <p className="text-gray-600 font-semibold">No reports yet</p>
          <p className="text-gray-500 text-sm">Reports you generate will appear here.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-semibold text-gray-900">Report History ({total})</h2>
        {catalogItems && catalogItems.length > 0 && (
          <select
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value)
              setParams({ ...params, type: e.target.value || undefined })
            }}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="">All Types</option>
            {catalogItems.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Type</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Format</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-700">Rows</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Generated</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => {
              const isActive = ACTIVE_REPORT_JOB_STATUSES.includes(job.status)
              const isComplete = job.status === 'complete'
              const isFailed = job.status === 'failed'

              return (
                <tr key={job.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-900">{job.type}</td>
                  <td className="px-4 py-3 text-gray-700">{job.format.toUpperCase()}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${
                        isComplete
                          ? 'bg-green-100 text-green-700'
                          : isFailed
                            ? 'bg-red-100 text-red-700'
                            : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {isComplete && <CheckCircle className="w-3 h-3" />}
                      {isFailed && <AlertCircle className="w-3 h-3" />}
                      {isActive && <Clock className="w-3 h-3 animate-spin" />}
                      {getReportJobStatusLabel(job.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-900 tabular-nums">{job.rowCount?.toLocaleString() ?? '-'}</td>
                  <td className="px-4 py-3 text-gray-700">
                    <div>
                      <p>{new Date(job.queuedAt).toLocaleDateString()}</p>
                      <p className="text-gray-500 text-xs">{new Date(job.queuedAt).toLocaleTimeString()}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {isComplete && job.downloadUrl && (
                        <a
                          href={job.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Download"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {historyResult?.nextCursor && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button
            onClick={() => setParams({ ...params, cursor: historyResult.nextCursor })}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold"
          >
            Load More
          </button>
        </div>
      )}
    </div>
  )
}
